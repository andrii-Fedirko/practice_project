import { Ollama } from "ollama";

const EMBEDDING_DIMENSIONS = 768;
const ollama = new Ollama({
  host: process.env.OLLAMA_ENDPOINT || "http://localhost:11434",
});
const MODEL = process.env.OLLAMA_EMBEDDING_MODEL || "embeddinggemma";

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
