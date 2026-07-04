import { PlannerInput } from "../schema";
import { GroqProvider } from "./groq-provider";
import { GeminiProvider } from "./gemini-provider";
import { MockProvider } from "./mock-provider";
import { cleanJsonString } from "./provider";

export async function generateCookingPlanWithFallback(input: PlannerInput): Promise<string> {
  const providersToTry: { name: string; action: () => Promise<string> }[] = [];

  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  const isDev = process.env.NODE_ENV !== "production";
  const enableDevFallback = process.env.ENABLE_DEV_FALLBACK === "true";

  // 1. Setup Groq Provider if key is configured
  if (groqKey && groqKey !== "your_groq_api_key_here") {
    const groq = new GroqProvider();
    providersToTry.push({
      name: "Groq",
      action: async () => {
        // Strict retry strategy: maximum 2 attempts for transient errors
        let lastError: unknown = null;
        for (let attempt = 1; attempt <= 2; attempt++) {
          try {
            console.log(`[AI Engine] Attempting Groq (attempt ${attempt}/2)...`);
            return await groq.generate(input);
          } catch (error: unknown) {
            lastError = error;
            const errMessage = error instanceof Error ? error.message : String(error);
            console.warn(`[AI Engine] Groq attempt ${attempt} failed: ${errMessage}`);
            if (attempt < 2) {
              // Wait briefly before retrying (exponential backoff 500ms)
              await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
            }
          }
        }
        throw lastError || new Error("Groq generation failed after retries");
      },
    });
  }

  // 2. Setup Gemini Provider if key is configured
  if (geminiKey && geminiKey !== "your_gemini_api_key_here") {
    const gemini = new GeminiProvider();
    providersToTry.push({
      name: "Gemini",
      action: async () => {
        let lastError: unknown = null;
        for (let attempt = 1; attempt <= 2; attempt++) {
          try {
            console.log(`[AI Engine] Attempting Gemini fallback (attempt ${attempt}/2)...`);
            return await gemini.generate(input);
          } catch (error: unknown) {
            lastError = error;
            const errMessage = error instanceof Error ? error.message : String(error);
            console.warn(`[AI Engine] Gemini attempt ${attempt} failed: ${errMessage}`);
            if (attempt < 2) {
              await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
            }
          }
        }
        throw lastError || new Error("Gemini generation failed after retries");
      },
    });
  }

  // 3. Setup Developer Fallback Mode if keys are absent or providers fail, and env allows
  const isFallbackAllowed = isDev || enableDevFallback;
  if (isFallbackAllowed) {
    const mock = new MockProvider();
    providersToTry.push({
      name: "Developer Mock",
      action: async () => {
        console.log("[AI Engine] Providers unavailable. Using Developer Fallback Mode.");
        return await mock.generate(input);
      },
    });
  }

  if (providersToTry.length === 0) {
    throw new Error(
      "No AI provider (Groq or Gemini) is configured. Production environments require valid API credentials."
    );
  }

  // Execute fallback chain
  let lastChainError: unknown = null;
  for (const provider of providersToTry) {
    try {
      const rawResult = await provider.action();
      const cleaned = cleanJsonString(rawResult);
      
      // Basic check: is it non-empty?
      if (!cleaned) {
        throw new Error(`${provider.name} returned empty output after stripping fences`);
      }
      
      // Verify it compiles as JSON
      JSON.parse(cleaned);
      console.log(`[AI Engine] Successfully generated plan via ${provider.name}`);
      return cleaned;
    } catch (err: unknown) {
      lastChainError = err;
      const errMessage = err instanceof Error ? err.message : String(err);
      console.error(`[AI Engine] Chain execution failed for ${provider.name}: ${errMessage}`);
    }
  }

  // If all failed, throw the last error
  const finalErrMessage = lastChainError instanceof Error ? lastChainError.message : String(lastChainError);
  throw new Error(`AI generation failed: ${finalErrMessage}`);
}
