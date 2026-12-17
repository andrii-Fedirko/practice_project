import { ollama } from "./ollamaClient.js";
import { logAiCall } from "./aiTelemetry.js";

const EMBEDDING_DIMENSIONS = 768;
const MODEL = process.env.OLLAMA_EMBEDDING_MODEL || "embeddinggemma";
const SEARCH_QUERY_EXPANSIONS = [
  {
    pattern: /комед|сміш|весел|гумор/iu,
    terms: ["comedy", "funny", "humorous"],
  },
  {
    pattern: /сподоб|полюб|подоб|насолод/iu,
    terms: ["liked", "loved", "enjoyed"],
  },
  {
    pattern: /відгук|оцінк|гарн|добр|позитив/iu,
    terms: ["positive review", "liked", "loved", "enjoyed"],
  },
];

export function validateEmbeddingVector(vector) {
  if (
    !Array.isArray(vector) ||
    vector.length !== EMBEDDING_DIMENSIONS ||
    !vector.every(Number.isFinite)
  ) {
    throw new Error(
      `Embedding model must return a finite vector with ${EMBEDDING_DIMENSIONS} dimensions.`
    );
  }

  return vector;
}

export async function createEmbedding(text, feature = "embedding") {
  const startedAt = Date.now();

  try {
    const response = await ollama.embed({
      model: MODEL,
      input: text,
    });
    logAiCall({
      feature,
      durationMs: Date.now() - startedAt,
      response,
    });

    return validateEmbeddingVector(response.embeddings?.[0]);
  } catch (error) {
    logAiCall({
      feature,
      durationMs: Date.now() - startedAt,
      errorCode: error?.code || error?.name || "unknown",
    });
    throw error;
  }
}

export function expandSearchQuestion(question) {
  const relatedTerms = SEARCH_QUERY_EXPANSIONS.flatMap(({ pattern, terms }) =>
    pattern.test(question) ? terms : []
  );
  const uniqueTerms = [...new Set(relatedTerms)];

  return uniqueTerms.length
    ? `${question}\nRelated concepts: ${uniqueTerms.join(", ")}`
    : question;
}

export async function createQuestionEmbedding(
  question,
  feature = "embedding"
) {
  return createEmbedding(expandSearchQuestion(question), feature);
}
