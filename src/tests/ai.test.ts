import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cleanJsonString, withTimeout } from "../lib/ai/provider";
import { CookingPlanSchema, PlannerInput } from "../lib/schema";
import { generateCookingPlanWithFallback } from "../lib/ai/manager";

// Mock providers to avoid making real API calls during tests
vi.mock("../lib/ai/groq-provider", () => {
  return {
    GroqProvider: class MockGroqProvider {
      name = "groq";
      async generate(input: PlannerInput) {
        if (process.env.TEST_TRIGGER_GROQ_FAIL === "true") {
          throw new Error("Groq Rate Limit Exceeded");
        }
        if (process.env.TEST_TRIGGER_GROQ_TIMEOUT === "true") {
          await new Promise((resolve) => setTimeout(resolve, 200));
          throw new Error("Groq API request timed out");
        }
        return JSON.stringify({
          summary: { estimatedTotalCost: 15, budget: input.dailyBudget, isBudgetFeasible: true },
          meals: {
            breakfast: { name: "Oats", description: "Fast breakfast" },
            lunch: { name: "Dal", description: "Healthy lunch" },
            dinner: { name: "Stir-fry", description: "Easy dinner" },
          },
        });
      }
    },
  };
});

vi.mock("../lib/ai/gemini-provider", () => {
  return {
    GeminiProvider: class MockGeminiProvider {
      name = "gemini";
      async generate(input: PlannerInput) {
        if (process.env.TEST_TRIGGER_GEMINI_FAIL === "true") {
          throw new Error("Gemini API Error");
        }
        return JSON.stringify({
          summary: { estimatedTotalCost: 12, budget: input.dailyBudget, isBudgetFeasible: true },
          meals: {
            breakfast: { name: "Fruit bowl", description: "Fruit bowl breakfast" },
            lunch: { name: "Salad", description: "Healthy salad" },
            dinner: { name: "Soup", description: "Warm dinner soup" },
          },
        });
      }
    },
  };
});

describe("AI Integration Engine & Fallback Pipeline", () => {
  const dummyInput: PlannerInput = {
    dayType: "Normal Day",
    dietPreference: "Vegetarian",
    kitchenInventory: "rice, tomato",
    allergies: "",
    numPeople: 1,
    dailyBudget: 25,
  };

  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("GROQ_API_KEY", "mock_groq_key");
    vi.stubEnv("GEMINI_API_KEY", "mock_gemini_key");
    process.env.TEST_TRIGGER_GROQ_FAIL = "false";
    process.env.TEST_TRIGGER_GROQ_TIMEOUT = "false";
    process.env.TEST_TRIGGER_GEMINI_FAIL = "false";
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("cleanJsonString", () => {
    it("should remove markdown code fences from AI response string", () => {
      const rawResponse = "```json\n{\n  \"test\": \"value\"\n}\n```";
      const cleaned = cleanJsonString(rawResponse);
      expect(cleaned).toBe('{\n  "test": "value"\n}');
    });

    it("should remove plain code fences without language indicator", () => {
      const rawResponse = "```\n{\n  \"test\": \"value\"\n}\n```";
      const cleaned = cleanJsonString(rawResponse);
      expect(cleaned).toBe('{\n  "test": "value"\n}');
    });
  });

  describe("withTimeout wrapper", () => {
    it("should resolve normally if operation completes before timeout", async () => {
      const promise = new Promise((resolve) => setTimeout(() => resolve("done"), 10));
      const result = await withTimeout(promise, 50);
      expect(result).toBe("done");
    });

    it("should throw timeout error if operation exceeds threshold", async () => {
      const promise = new Promise((resolve) => setTimeout(() => resolve("done"), 100));
      await expect(withTimeout(promise, 20)).rejects.toThrow("API Request timed out");
    });
  });

  describe("CookingPlanSchema validations", () => {
    it("should parse valid outputs and supply defaults for missing fields", () => {
      const incompleteJson = {
        meals: {
          breakfast: { name: "Oats" },
          // lunch and dinner are missing
        },
      };

      const result = CookingPlanSchema.safeParse(incompleteJson);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.meals.breakfast.name).toBe("Oats");
        // default fields populated by schema
        expect(result.data.meals.lunch.name).toBe("");
        expect(result.data.meals.dinner.name).toBe("");
        expect(result.data.cookingTodoList).toEqual([]);
      }
    });

    it("should fail validation for structurally invalid inputs", () => {
      const badInput = "This is not JSON at all";
      const result = CookingPlanSchema.safeParse(badInput);
      expect(result.success).toBe(false);
    });
  });

  describe("generateCookingPlanWithFallback Manager", () => {
    it("should successfully generate plan via Groq when keys are present", async () => {
      const resultStr = await generateCookingPlanWithFallback(dummyInput);
      const parsed = JSON.parse(resultStr);

      expect(parsed.meals.breakfast.name).toBe("Oats");
    });

    it("should fall back to Gemini if Groq fails", async () => {
      process.env.TEST_TRIGGER_GROQ_FAIL = "true";

      const resultStr = await generateCookingPlanWithFallback(dummyInput);
      const parsed = JSON.parse(resultStr);

      // Should show Gemini's breakfast choice
      expect(parsed.meals.breakfast.name).toBe("Fruit bowl");
    });

    it("should fall back to Developer Mock Mode if both primary & secondary fail in development", async () => {
      process.env.TEST_TRIGGER_GROQ_FAIL = "true";
      process.env.TEST_TRIGGER_GEMINI_FAIL = "true";
      vi.stubEnv("ENABLE_DEV_FALLBACK", "true");

      const resultStr = await generateCookingPlanWithFallback(dummyInput);
      const parsed = JSON.parse(resultStr);

      // Should show Mock's breakfast choice
      expect(parsed.meals.breakfast.name).toBe("Masala Oats & Toast");
    });

    it("should fail and block Developer Fallback Mode in production environments", async () => {
      process.env.TEST_TRIGGER_GROQ_FAIL = "true";
      process.env.TEST_TRIGGER_GEMINI_FAIL = "true";
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("ENABLE_DEV_FALLBACK", "false");

      await expect(generateCookingPlanWithFallback(dummyInput)).rejects.toThrow();
    });

    it("should fail immediately if no AI credentials configured in production environment", async () => {
      vi.stubEnv("GROQ_API_KEY", "");
      vi.stubEnv("GEMINI_API_KEY", "");
      vi.stubEnv("NODE_ENV", "production");

      await expect(generateCookingPlanWithFallback(dummyInput)).rejects.toThrow(
        "No AI provider (Groq or Gemini) is configured"
      );
    });
  });
});
