import assert from "node:assert/strict";
import test from "node:test";
import { validateMovieInput } from "../validation/movieInput.js";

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
