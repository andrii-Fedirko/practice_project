import assert from "node:assert/strict";
import test from "node:test";
import {
  AI1_EVALUATION_CASES,
  runAi1Evaluation,
  validateAi1Result,
} from "../services/aiEvaluation.js";

test("validates Variant 19 AI-1 result rules", () => {
  for (let rating = 1; rating <= 5; rating += 1) {
    for (const mood of ["positive", "neutral", "negative"]) {
      assert.equal(validateAi1Result({ rating, mood }), true);
    }
  }

  assert.equal(validateAi1Result({ rating: 0, mood: "positive" }), false);
  assert.equal(validateAi1Result({ rating: 6, mood: "positive" }), false);
  assert.equal(validateAi1Result({ rating: 3, mood: "mixed" }), false);
  assert.equal(validateAi1Result({ rating: 3.5, mood: "neutral" }), false);
  assert.equal(validateAi1Result(null), false);
});

test("runs all five Ukrainian evaluation cases", async () => {
  const analyzedTexts = [];
  const report = await runAi1Evaluation(async (text) => {
    analyzedTexts.push(text);
    return { rating: 3, mood: "neutral" };
  });

  assert.equal(AI1_EVALUATION_CASES.length, 5);
  assert.equal(analyzedTexts.length, 5);
  assert.equal(report.cases.length, 5);
  assert.equal(report.passRate, 1);
  assert.deepEqual(
    report.cases.map(({ status }) => status),
    ["PASS", "PASS", "PASS", "PASS", "PASS"]
  );
});

test("reports invalid AI-1 results and errors as failures", async () => {
  let callCount = 0;
  const report = await runAi1Evaluation(async () => {
    callCount += 1;
    if (callCount === 1) {
      return { rating: 6, mood: "positive" };
    }
    throw new Error("AI unavailable");
  });

  assert.equal(report.cases[0].status, "FAIL");
  assert.equal(report.cases[1].status, "FAIL");
  assert.equal(report.passRate, 0);
});
