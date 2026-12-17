import { createEmbedding } from "./embeddingService.js";
import { buildMovieFragment, deleteEmbedding, saveEmbedding } from "./vectorStore.js";

export async function saveMovieEmbedding(movie) {
  if (!process.env.RAG_DATABASE_URL) {
    throw new Error("RAG_DATABASE_URL is not configured.");
  }

  const content = buildMovieFragment(movie);
  const vector = await createEmbedding(content);
  await saveEmbedding(movie.id, content, vector);
}

export function saveMovieEmbeddingSafely(movie) {
  void saveMovieEmbedding(movie).catch((error) => {
    console.error("Could not index movie", {
      errorCode: error?.code || error?.name || "unknown",
    });
  });
}

export function deleteMovieEmbeddingSafely(movieId) {
  void deleteEmbedding(movieId).catch((error) => {
    console.error("Could not delete embedding", {
      errorCode: error?.code || error?.name || "unknown",
    });
  });
}
