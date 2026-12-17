import { Ollama } from "ollama";

export const OLLAMA_REQUEST_TIMEOUT_MS = 90_000;
export const OLLAMA_MAX_RETRIES = 2;
export const OLLAMA_RETRY_DELAY_MS = 500;

function isTransientError(error) {
  const code = error?.code || error?.cause?.code;

  return (
    error?.name === "AbortError" ||
    error?.name === "TimeoutError" ||
    error instanceof TypeError ||
    ["ECONNRESET", "ECONNREFUSED", "ETIMEDOUT", "EAI_AGAIN"].includes(code)
  );
}

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export function createOllamaFetch({
  fetchImpl = globalThis.fetch,
  timeoutMs = OLLAMA_REQUEST_TIMEOUT_MS,
  maxRetries = OLLAMA_MAX_RETRIES,
  retryDelayMs = OLLAMA_RETRY_DELAY_MS,
} = {}) {
  return async (input, init = {}) => {
    const callerSignal = init.signal;

    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      const abortFromCaller = () => controller.abort(callerSignal?.reason);

      callerSignal?.addEventListener("abort", abortFromCaller, { once: true });

      try {
        const response = await fetchImpl(input, {
          ...init,
          signal: controller.signal,
        });

        const shouldRetry =
          response.status === 429 ||
          (response.status >= 500 && response.status <= 599);

        if (shouldRetry && attempt < maxRetries) {
          await response.body?.cancel();
          await sleep(retryDelayMs * 2 ** attempt);
          continue;
        }

        return response;
      } catch (error) {
        if (callerSignal?.aborted || !isTransientError(error)) {
          throw error;
        }

        if (attempt === maxRetries) {
          throw error;
        }

        await sleep(retryDelayMs * 2 ** attempt);
      } finally {
        clearTimeout(timeoutId);
        callerSignal?.removeEventListener("abort", abortFromCaller);
      }
    }

    throw new Error("Ollama request failed.");
  };
}

export function createOllamaClient({
  host = process.env.OLLAMA_ENDPOINT || "http://localhost:11434",
  fetchImpl,
  timeoutMs,
  maxRetries,
  retryDelayMs,
} = {}) {
  return new Ollama({
    host,
    fetch: createOllamaFetch({
      fetchImpl,
      timeoutMs,
      maxRetries,
      retryDelayMs,
    }),
  });
}

export const ollama = createOllamaClient();
