export const AI_UNAVAILABLE_MESSAGE =
  'AI-функція тимчасово недоступна, решта застосунку працює'

export const AI_RATE_LIMIT_MESSAGE =
  'Забагато запитів, спробуйте за хвилину'

export class AiHttpError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'AiHttpError'
    this.status = status
  }
}

export function createAiHttpError(status, payload, fallback) {
  const message =
    typeof payload?.error === 'string' && payload.error.trim()
      ? payload.error
      : fallback

  return new AiHttpError(status, message)
}

export function getAiRequestError(error, fallback) {
  if (error instanceof AiHttpError) {
    if (error.status === 503) {
      return AI_UNAVAILABLE_MESSAGE
    }
    if (error.status === 429) {
      return AI_RATE_LIMIT_MESSAGE
    }
    return error.message || fallback
  }

  if (error instanceof TypeError) {
    return 'Не вдалося зв’язатися із сервером. Спробуйте ще раз.'
  }
  if (error instanceof SyntaxError) {
    return 'Сервер повернув некоректну відповідь.'
  }
  return error instanceof Error && error.message ? error.message : fallback
}
