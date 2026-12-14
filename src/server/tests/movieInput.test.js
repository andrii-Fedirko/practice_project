import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeMovieInput,
  validateMovieInput,
} from "../validation/movieInput.js";

test("requires a title containing non-whitespace characters", () => {
  assert.match(validateMovieInput({ title: "   ", status: "переглянуто" }), /title/);
  assert.match(validateMovieInput({ status: "переглянуто" }), /title/);
  assert.equal(
    validateMovieInput({ title: "  Arrival  ", status: "переглянуто" }),
    null
  );
});

test("accepts only the two supported movie statuses", () => {
  for (const status of ["хочу подивитися", "переглянуто"]) {
    assert.equal(validateMovieInput({ title: "Arrival", status }), null);
  }

  assert.match(
    validateMovieInput({ title: "Arrival", status: "в процесі" }),
    /status/
  );
});

test("normalizes the same movie fields for create and update", () => {
  assert.deepEqual(
    normalizeMovieInput({
      title: "  Arrival  ",
      genre: "  Science fiction ",
      status: "переглянуто",
      review: "  Great film.  ",
      rating: "5",
      mood: "positive",
    }),
    {
      title: "Arrival",
      genre: "Science fiction",
      status: "переглянуто",
      review: "Great film.",
      rating: 5,
      mood: "positive",
    },
  );
  assert.deepEqual(
    normalizeMovieInput({ title: "Arrival", status: "хочу подивитися" }),
    {
      title: "Arrival",
      genre: "",
      status: "хочу подивитися",
      review: "",
      rating: null,
      mood: null,
    },
  );
});

test("validates and normalizes optional rating and mood", () => {
  assert.equal(
    validateMovieInput({
      title: "Arrival",
      status: "переглянуто",
      rating: 3,
      mood: "neutral",
    }),
    null,
  );
  assert.match(
    validateMovieInput({
      title: "Arrival",
      status: "переглянуто",
      rating: 6,
    }),
    /rating/,
  );
  assert.match(
    validateMovieInput({
      title: "Arrival",
      status: "переглянуто",
      mood: "mixed",
    }),
    /mood/,
  );
});
