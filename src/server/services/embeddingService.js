import { Ollama } from "ollama";

const EMBEDDING_DIMENSIONS = 768;
const ollama = new Ollama({
  host: process.env.OLLAMA_ENDPOINT || "http://localhost:11434",
});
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

export async function createEmbedding(text) {
  const response = await ollama.embed({
    model: MODEL,
    input: text,
  });

  return validateEmbeddingVector(response.embeddings?.[0]);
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

export async function createQuestionEmbedding(question) {
  return createEmbedding(expandSearchQuestion(question));
}
