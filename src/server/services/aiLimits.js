export const AI_OUTPUT_TOKEN_LIMIT = 500;
export const AI_SHORT_INPUT_LIMIT = 1000;
export const AI_LONG_INPUT_LIMIT = 4000;
export const AI_RATE_LIMIT_WINDOW_MS = 60_000;
export const AI_RATE_LIMIT_MAX_REQUESTS = 10;

export function exceedsTextLimit(value, maximumLength) {
  return typeof value === "string" && value.length > maximumLength;
}

export function createAiRateLimiter({
  maxRequests = AI_RATE_LIMIT_MAX_REQUESTS,
  windowMs = AI_RATE_LIMIT_WINDOW_MS,
  now = () => Date.now(),
} = {}) {
  const requestTimesBySource = new Map();

  return (req, res, next) => {
    const source = req.ip || req.socket?.remoteAddress || "unknown";
    const currentTime = now();
    const windowStart = currentTime - windowMs;

    for (const [knownSource, timestamps] of requestTimesBySource) {
      if (!timestamps.some((timestamp) => timestamp > windowStart)) {
        requestTimesBySource.delete(knownSource);
      }
    }

    const requestTimes = (requestTimesBySource.get(source) || []).filter(
      (timestamp) => timestamp > windowStart
    );

    if (requestTimes.length >= maxRequests) {
      res.setHeader("Retry-After", Math.ceil(windowMs / 1000));
      return res.status(429).json({
        error: "Забагато запитів, спробуйте за хвилину",
      });
    }

    requestTimes.push(currentTime);
    requestTimesBySource.set(source, requestTimes);
    return next();
  };
}
