import { NextRequest, NextResponse } from "next/server";
import { PlannerInputSchema, CookingPlanSchema } from "@/lib/schema";
import { generateCookingPlanWithFallback } from "@/lib/ai/manager";
import { postProcessGroceryList } from "@/lib/grocery";
import { calculateBudgetFeasibility } from "@/lib/budget";

// Simple in-memory rate limiter for local assessment / dev
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATELIMIT_LIMIT = 20; // 20 requests
const RATELIMIT_WINDOW = 60 * 1000; // per minute

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATELIMIT_WINDOW });
    return false;
  }

  if (now > record.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATELIMIT_WINDOW });
    return false;
  }

  if (record.count >= RATELIMIT_LIMIT) {
    return true;
  }

  record.count++;
  return false;
}

export async function POST(request: NextRequest) {
  try {
    // 1. IP Rate Limiting
    const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";
    if (checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a minute before trying again." },
        { status: 429 }
      );
    }

    // 2. Payload size checking
    const contentLength = request.headers.get("content-length");
    if (contentLength && parseInt(contentLength, 10) > 50 * 1024) {
      return NextResponse.json(
        { error: "Payload too large. Please shorten your descriptions." },
        { status: 413 }
      );
    }

    const bodyText = await request.text();
    if (bodyText.length > 50 * 1024) {
      return NextResponse.json(
        { error: "Payload too large. Please shorten your descriptions." },
        { status: 413 }
      );
    }

    // 3. Input Validation
    let rawBody: unknown;
    try {
      rawBody = JSON.parse(bodyText);
    } catch {
      return NextResponse.json({ error: "Malformed JSON payload" }, { status: 400 });
    }

    const inputValidation = PlannerInputSchema.safeParse(rawBody);
    if (!inputValidation.success) {
      // Return clear, safe validation messages
      const errors = inputValidation.error.issues.map((err) => `${err.path.join(".")}: ${err.message}`).join(", ");
      return NextResponse.json({ error: `Invalid input data: ${errors}` }, { status: 400 });
    }

    const input = inputValidation.data;

    // 4. Generate Cooking Plan via central manager (Groq with Gemini Fallback)
    let aiStringResult: string;
    try {
      aiStringResult = await generateCookingPlanWithFallback(input);
    } catch (error: unknown) {
      const errMessage = error instanceof Error ? error.message : String(error);
      console.error("[API Error] AI Generation fell through:", errMessage);
      // Return secure user-friendly error, no stack trace, no secret leakage
      return NextResponse.json(
        { error: "AI planner was unable to generate your menu. Please check your connection and try again." },
        { status: 502 }
      );
    }

    // 5. Parse and Validate AI Response
    let rawPlan: unknown;
    try {
      rawPlan = JSON.parse(aiStringResult);
    } catch (parseError) {
      console.error("[API Error] Failed to parse generated string as JSON:", parseError);
      return NextResponse.json(
        { error: "The AI returned a malformed plan structure. Please try again." },
        { status: 502 }
      );
    }

    const planValidation = CookingPlanSchema.safeParse(rawPlan);
    if (!planValidation.success) {
      console.error("[API Error] Zod output validation failed:", planValidation.error.format());
      return NextResponse.json(
        { error: "The AI output did not match the required format constraints. Please try again." },
        { status: 502 }
      );
    }

    const validatedPlan = planValidation.data;

    // 6. Application-Side Post Processing (Grocery & Budget calculations)
    // Deduplicate and filter out kitchen inventory items
    const processedGroceryList = postProcessGroceryList(
      validatedPlan.groceryList,
      input.kitchenInventory
    );

    // Perform deterministic budget calculation on the post-processed list
    const budgetFeasibility = calculateBudgetFeasibility(
      processedGroceryList,
      input.dailyBudget
    );

    // Map processed attributes back into the final payload
    const finalPlan = {
      ...validatedPlan,
      groceryList: processedGroceryList,
      summary: {
        ...validatedPlan.summary,
        estimatedTotalCost: budgetFeasibility.estimatedTotalCost,
        budget: budgetFeasibility.budget,
        isBudgetFeasible: budgetFeasibility.isBudgetFeasible,
        budgetMessage: budgetFeasibility.budgetMessage,
        // Keep the total cooking minutes from LLM
        totalCookingTimeMinutes: validatedPlan.summary.totalCookingTimeMinutes || 0,
      },
    };

    return NextResponse.json(finalPlan, { status: 200 });
  } catch (globalError: unknown) {
    const errMessage = globalError instanceof Error ? globalError.message : String(globalError);
    console.error("[API Global Error]:", errMessage);
    return NextResponse.json(
      { error: "An unexpected server error occurred. Please try again." },
      { status: 500 }
    );
  }
}
