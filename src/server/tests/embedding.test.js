import assert from "node:assert/strict";
import test from "node:test";
import { demoMovies } from "../data/demoMovies.js";
import {
  expandSearchQuestion,
  validateEmbeddingVector,
} from "../services/embeddingService.js";
import { buildMovieFragment } from "../services/vectorStore.js";

test("validates 768 finite embedding dimensions", () => {
  assert.equal(validateEmbeddingVector(Array(768).fill(0)).length, 768);
  assert.throws(() => validateEmbeddingVector(Array(767).fill(0)), /768/);
  assert.throws(() => validateEmbeddingVector([NaN, ...Array(767).fill(0)]), /finite/);
});

test("expands Ukrainian search questions with matching English concepts", () => {
  assert.equal(
    expandSearchQuestion("Смішні фільми з гарним відгуком"),
    "Смішні фільми з гарним відгуком\nRelated concepts: comedy, funny, humorous, positive review, liked, loved, enjoyed"
  );
  assert.equal(expandSearchQuestion("What is in my list?"), "What is in my list?");
});

test("builds a movie fragment from the Variant 19 fields", () => {
  assert.equal(
    buildMovieFragment({
      title: "Game Night",
      genre: "Comedy, mystery",
      status: "переглянуто",
      review: "I loved this comedy.",
    }),
    "Title: Game Night\nGenre: Comedy, mystery\nStatus: переглянуто\nReview: I loved this comedy."
  );
});

test("provides diverse demo records and clearly liked comedies", () => {
  const likedComedies = demoMovies.filter(
    (movie) =>
      movie.genre.includes("Comedy") &&
      movie.mood === "positive" &&
      /love|like|enjoy|laugh/i.test(movie.review)
  );
  const genres = new Set(demoMovies.map((movie) => movie.genre.split(",")[0]));
  const statuses = new Set(demoMovies.map((movie) => movie.status));

  assert.ok(demoMovies.length >= 10);
  assert.ok(genres.size >= 5);
  assert.equal(statuses.size, 2);
  assert.ok(likedComedies.length >= 3);
});
