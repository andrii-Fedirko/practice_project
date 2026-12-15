import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { Ollama } from "ollama";
import { createQuestionEmbedding } from "./embeddingService.js";
import { searchSimilar } from "./vectorStore.js";

const ollama = new Ollama({
  host: process.env.OLLAMA_ENDPOINT || "http://localhost:11434",
});
const MODEL = process.env.OLLAMA_CHAT_MODEL || "qwen3:4b-instruct";
const promptPath = fileURLToPath(
  new URL("../Prompts/ai2-system.txt", import.meta.url)
);
const ai2SystemPrompt = fs.readFileSync(promptPath, "utf8");

export function buildQuestionPrompt(matches, question) {
  const context = matches.length
    ? matches
        .map((match, index) => `[${index + 1}]\n${match.content}`)
        .join("\n\n")
    : "Записів, що відповідають запитанню, не знайдено.";

  return `CONTEXT:\n${context}\n\nQUESTION:\n${question}`;
}

export async function answerQuestion(question) {
  if (typeof question !== "string" || !question.trim()) {
    throw new Error("EMPTY_QUESTION");
  }

  let questionVector;
  try {
    questionVector = await createQuestionEmbedding(question.trim());
  } catch (error) {
    console.error("Could not embed AI question:", error);
    throw new Error("OLLAMA_UNAVAILABLE");
  }

  let matches;
  try {
    matches = await searchSimilar(questionVector, 3);
  } catch (error) {
    console.error("Could not search movie embeddings:", error);
    throw new Error("DATABASE_UNAVAILABLE");
  }

  let answer;
  try {
    const response = await ollama.chat({
      model: MODEL,
      messages: [
        { role: "system", content: ai2SystemPrompt },
        { role: "user", content: buildQuestionPrompt(matches, question.trim()) },
      ],
      options: { temperature: 0.2 },
    });
    answer = response.message?.content?.trim();
    if (!answer) {
      throw new Error("Empty chat response.");
    }
  } catch (error) {
    console.error("Could not generate AI answer:", error);
    throw new Error("OLLAMA_UNAVAILABLE");
  }

  return {
    answer,
    sources: matches.map((match, index) => ({
      number: index + 1,
      recordId: match.record_id,
      content: match.content,
      similarity: match.similarity,
    })),
  };
}
