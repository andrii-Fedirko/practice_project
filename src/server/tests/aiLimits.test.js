import assert from "node:assert/strict";
import test from "node:test";
import {
  AI_LONG_INPUT_LIMIT,
  AI_SHORT_INPUT_LIMIT,
  createAiRateLimiter,
  exceedsTextLimit,
} from "../services/aiLimits.js";

test("checks short and long AI input limits", () => {
  assert.equal(
    exceedsTextLimit("x".repeat(AI_SHORT_INPUT_LIMIT + 1), AI_SHORT_INPUT_LIMIT),
    true
  );
  assert.equal(
    exceedsTextLimit("x".repeat(AI_SHORT_INPUT_LIMIT), AI_SHORT_INPUT_LIMIT),
    false
  );
  assert.equal(
    exceedsTextLimit("x".repeat(AI_LONG_INPUT_LIMIT + 1), AI_LONG_INPUT_LIMIT),
    true
  );
});

test("rate limits 10 requests per source per minute", () => {
  let currentTime = 1_000;
  const limiter = createAiRateLimiter({
    maxRequests: 10,
    windowMs: 60_000,
    now: () => currentTime,
  });
  const statuses = [];
  let nextCalls = 0;

  const request = { ip: "127.0.0.1", socket: {} };
  const response = {
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(status) {
      statuses.push(status);
      return this;
    },
    json(payload) {
      this.payload = payload;
      return this;
    },
  };
  const next = () => {
    nextCalls += 1;
  };

  for (let requestIndex = 0; requestIndex < 11; requestIndex += 1) {
    limiter(request, response, next);
  }

  assert.equal(nextCalls, 10);
  assert.deepEqual(statuses, [429]);
  assert.equal(response.headers["Retry-After"], 60);
  assert.equal(
    response.payload.error,
    "Забагато запитів, спробуйте за хвилину"
  );

  currentTime += 60_001;
  limiter(request, response, next);
  assert.equal(nextCalls, 11);
});
