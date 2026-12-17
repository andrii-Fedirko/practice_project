import assert from "node:assert/strict";
import test from "node:test";
import { createOllamaFetch } from "../services/ollamaClient.js";

test("retries 429 and 5xx responses up to two times", async () => {
  for (const status of [429, 500]) {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      return new Response(null, { status });
    };
    const fetchWithRetry = createOllamaFetch({
      fetchImpl,
      retryDelayMs: 0,
    });

    const response = await fetchWithRetry("http://ollama.test/api/chat");

    assert.equal(response.status, status);
    assert.equal(calls, 3);
  }
});

test("does not retry 400, 401, or 404 responses", async () => {
  for (const status of [400, 401, 404]) {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      return new Response(null, { status });
    };
    const fetchWithRetry = createOllamaFetch({
      fetchImpl,
      retryDelayMs: 0,
    });

    const response = await fetchWithRetry("http://ollama.test/api/chat");

    assert.equal(response.status, status);
    assert.equal(calls, 1);
  }
});

test("retries transient network errors", async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    throw new TypeError("Connection refused");
  };
  const fetchWithRetry = createOllamaFetch({
    fetchImpl,
    retryDelayMs: 0,
  });

  await assert.rejects(
    fetchWithRetry("http://ollama.test/api/chat"),
    TypeError
  );
  assert.equal(calls, 3);
});

test("retries request timeout errors", async () => {
  let calls = 0;
  const fetchImpl = (_input, { signal }) =>
    new Promise((_resolve, reject) => {
      calls += 1;
      signal.addEventListener(
        "abort",
        () => {
          const error = new Error("Request aborted");
          error.name = "AbortError";
          reject(error);
        },
        { once: true }
      );
    });
  const fetchWithRetry = createOllamaFetch({
    fetchImpl,
    timeoutMs: 1,
    retryDelayMs: 0,
  });

  await assert.rejects(
    fetchWithRetry("http://ollama.test/api/chat"),
    { name: "AbortError" }
  );
  assert.equal(calls, 3);
});
