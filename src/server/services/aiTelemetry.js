export const DEFAULT_AI_FEATURE = "ai-call";

function normalizeCount(value) {
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function getAiTokenCounts(response) {
  return {
    inputTokens: normalizeCount(
      response?.prompt_eval_count ??
        response?.usage?.prompt_tokens ??
        response?.usage?.input_tokens
    ),
    outputTokens: normalizeCount(
      response?.eval_count ??
        response?.usage?.completion_tokens ??
        response?.usage?.output_tokens
    ),
  };
}

function normalizeFeature(feature) {
  if (typeof feature !== "string") {
    return DEFAULT_AI_FEATURE;
  }

  const normalized = feature
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);

  return normalized || DEFAULT_AI_FEATURE;
}

export function logAiCall({
  feature = DEFAULT_AI_FEATURE,
  durationMs,
  response,
  inputTokens,
  outputTokens,
  errorCode,
  step,
  stepCount,
} = {}) {
  const responseTokens = getAiTokenCounts(response);
  const safeDuration = normalizeCount(durationMs);
  const safeInputTokens = normalizeCount(inputTokens ?? responseTokens.inputTokens);
  const safeOutputTokens =
    normalizeCount(outputTokens ?? responseTokens.outputTokens);

  console.info("AI model call", {
    feature: normalizeFeature(feature),
    durationMs: safeDuration,
    inputTokens: safeInputTokens,
    outputTokens: safeOutputTokens,
    status: errorCode ? "error" : "success",
    ...(errorCode ? { errorCode } : {}),
    ...(Number.isInteger(step) ? { step } : {}),
    ...(Number.isInteger(stepCount) ? { stepCount } : {}),
  });
}
