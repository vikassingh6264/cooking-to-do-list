import { Groq } from "groq-sdk";
import { AIProvider, withTimeout } from "./provider";
import { PlannerInput } from "../schema";
import { SYSTEM_PROMPT, buildUserPrompt } from "./prompts/cooking-plan";

export class GroqProvider implements AIProvider {
  name = "groq";

  async generate(input: PlannerInput): Promise<string> {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error("GROQ_API_KEY is not configured");
    }
    const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

    const groq = new Groq({ apiKey });

    const requestPromise = groq.chat.completions.create({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildUserPrompt(input) },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    }).then((response) => {
      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("Groq returned an empty response");
      }
      return content;
    });

    // Enforce 15s timeout
    return withTimeout(requestPromise, 15000, "Groq API request timed out");
  }
}
