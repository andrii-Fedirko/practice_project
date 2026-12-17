import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { AI_OUTPUT_TOKEN_LIMIT } from "./aiLimits.js";
import { createQuestionEmbedding } from "./embeddingService.js";
import { ollama } from "./ollamaClient.js";
import { logAiCall } from "./aiTelemetry.js";
import { wrapPromptData } from "./promptData.js";
import { searchSimilar } from "./vectorStore.js";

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

  return `${wrapPromptData("context", context)}\n\n${wrapPromptData(
    "question",
    question
  )}`;
}

export function recoverGroundedLikedComedyAnswer(question, matches, answer) {
  if (!/немає інформац|не містить відповіді|не можу відповісти/iu.test(answer)) {
    return null;
  }

  const asksAboutComedy = /комед|смішн|весел|comedy|funny/iu.test(question);
  const asksAboutPositiveReviews =
    /сподоб|полюб|liked|loved|enjoy|відгук|оцінк/iu.test(question);
  if (!asksAboutComedy || !asksAboutPositiveReviews) {
    return null;
  }

  const supportedMatches = matches
    .map((match, index) => {
      const title = match.content.match(/^Title:\s*(.+)$/im)?.[1]?.trim();
      const genre = match.content.match(/^Genre:\s*(.+)$/im)?.[1] || "";
      const review = match.content.match(/^Review:\s*(.+)$/im)?.[1] || "";

      if (
        !title ||
        !/comedy|комед/iu.test(genre) ||
        !/\b(?:i\s+)?(?:really\s+)?(?:liked|loved|enjoyed)\b|made me laugh|сподоб|полюб/iu.test(
          review
        )
      ) {
        return null;
      }

      return { title, number: index + 1 };
    })
    .filter(Boolean);

  if (!supportedMatches.length) {
    return null;
  }

  const titles = supportedMatches.map(({ title }) => title).join(", ");
  const citations = supportedMatches
    .map(({ number }) => `[${number}]`)
    .join(", ");
  return `Вам сподобалися: ${titles} ${citations}.`;
}

export async function answerQuestion(question, feature = "rag") {
  if (typeof question !== "string" || !question.trim()) {
    throw new Error("EMPTY_QUESTION");
  }

  let questionVector;
  try {
    questionVector = await createQuestionEmbedding(question.trim(), feature);
  } catch (error) {
    console.error("Could not embed AI question", {
      errorCode: error?.code || error?.name || "unknown",
    });
    throw new Error("OLLAMA_UNAVAILABLE");
  }

  let matches;
  try {
    matches = await searchSimilar(questionVector, 3);
  } catch (error) {
    console.error("Could not search movie embeddings", {
      errorCode: error?.code || error?.name || "unknown",
    });
    throw new Error("DATABASE_UNAVAILABLE");
  }

  let answer;
  const startedAt = Date.now();
  try {
    const response = await ollama.chat({
      model: MODEL,
      messages: [
        { role: "system", content: ai2SystemPrompt },
        { role: "user", content: buildQuestionPrompt(matches, question.trim()) },
      ],
      options: {
        temperature: 0.2,
        num_predict: AI_OUTPUT_TOKEN_LIMIT,
      },
    });
    logAiCall({
      feature,
      durationMs: Date.now() - startedAt,
      response,
    });
    answer = response.message?.content?.trim();
    if (!answer) {
      throw new Error("Empty chat response.");
    }
  } catch (error) {
    logAiCall({
      feature,
      durationMs: Date.now() - startedAt,
      errorCode: error?.code || error?.name || "unknown",
    });
    console.error("Could not generate AI answer", {
      errorCode: error?.code || error?.name || "unknown",
    });
    throw new Error("OLLAMA_UNAVAILABLE");
  }

  answer =
    recoverGroundedLikedComedyAnswer(question.trim(), matches, answer) || answer;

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
