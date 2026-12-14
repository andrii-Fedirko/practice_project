import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { Ollama } from "ollama";
import { z } from "zod";

const ollama = new Ollama({
  host: process.env.OLLAMA_ENDPOINT || "http://localhost:11434",
});

const MODEL = process.env.OLLAMA_CHAT_MODEL || "qwen3:4b-instruct";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const promptPath = path.join(__dirname, "..", "Prompts", "ai1-system.txt");
const ai1SystemPrompt = fs.readFileSync(promptPath, "utf-8");

const ReviewResultSchema = z.object({
  rating: z
    .number()
    .int()
    .min(1)
    .max(5)
    .describe("Movie or series rating from 1 to 5"),
  mood: z
    .enum(["positive", "neutral", "negative"])
    .describe("Overall mood of the review: positive, neutral, or negative"),
});

const reviewJsonSchema = {
  type: "object",
  properties: {
    rating: {
      type: "integer",
      minimum: 1,
      maximum: 5,
      description: "Movie or series rating from 1 to 5",
    },
    mood: {
      type: "string",
      enum: ["positive", "neutral", "negative"],
      description: "Overall mood of the review: positive, neutral, or negative",
    },
  },
  required: ["rating", "mood"],
};

export async function analyzeReview(reviewText) {
  if (!reviewText || !reviewText.trim()) {
    throw new Error("EMPTY_INPUT");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 180_000);

  try {
    const response = await ollama.chat({
      model: MODEL,
      messages: [
        { role: "system", content: ai1SystemPrompt },
        { role: "user", content: reviewText.trim() },
      ],
      format: reviewJsonSchema,
      options: {
        temperature: 0.2,
      },
    });

    const parsed = JSON.parse(response.message.content);
    const validated = ReviewResultSchema.parse(parsed);

    return validated;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("AI_TIMEOUT");
    }
    if (error instanceof SyntaxError || error instanceof z.ZodError) {
      throw new Error("AI_INVALID_JSON");
    }
    throw new Error("AI_UNAVAILABLE");
  } finally {
    clearTimeout(timeoutId);
  }
}