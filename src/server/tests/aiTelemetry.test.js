import assert from "node:assert/strict";
import test from "node:test";
import { getAiTokenCounts } from "../services/aiTelemetry.js";

test("reads Ollama token counters and handles missing values", () => {
  assert.deepEqual(
    getAiTokenCounts({
      prompt_eval_count: 12,
      eval_count: 34,
    }),
    { inputTokens: 12, outputTokens: 34 }
  );

  assert.deepEqual(getAiTokenCounts({}), {
    inputTokens: null,
    outputTokens: null,
  });
});

test("reads token counters from usage objects", () => {
  assert.deepEqual(
    getAiTokenCounts({
      usage: {
        input_tokens: 5,
        output_tokens: 8,
      },
    }),
    { inputTokens: 5, outputTokens: 8 }
  );
});
