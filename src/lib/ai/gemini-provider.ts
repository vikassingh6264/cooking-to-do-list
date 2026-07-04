import { GoogleGenerativeAI } from "@google/generative-ai";
import { AIProvider, withTimeout } from "./provider";
import { PlannerInput } from "../schema";
import { SYSTEM_PROMPT, buildUserPrompt } from "./prompts/cooking-plan";

export class GeminiProvider implements AIProvider {
  name = "gemini";

  async generate(input: PlannerInput): Promise<string> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured");
    }
    const modelName = process.env.GEMINI_MODEL || "gemini-1.5-flash";

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: modelName,
      systemInstruction: SYSTEM_PROMPT,
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const requestPromise = model
      .generateContent({
        contents: [{ role: "user", parts: [{ text: buildUserPrompt(input) }] }],
      })
      .then((result) => {
        const content = result.response.text();
        if (!content) {
          throw new Error("Gemini returned an empty response");
        }
        return content;
      });

    // Enforce 15s timeout
    return withTimeout(requestPromise, 15000, "Gemini API request timed out");
  }
}
