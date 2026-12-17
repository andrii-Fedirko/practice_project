import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AI_RATE_LIMIT_MESSAGE,
  AI_UNAVAILABLE_MESSAGE,
  createAiHttpError,
  getAiRequestError,
} from './aiError.js'

test('maps AI unavailable responses to the catalog-safe message', () => {
  const error = createAiHttpError(503, { error: 'server detail' }, 'fallback')

  assert.equal(getAiRequestError(error, 'fallback'), AI_UNAVAILABLE_MESSAGE)
})

test('maps rate-limit responses to the retry message', () => {
  const error = createAiHttpError(429, { error: 'server detail' }, 'fallback')

  assert.equal(getAiRequestError(error, 'fallback'), AI_RATE_LIMIT_MESSAGE)
})

test('keeps a short server message for other HTTP errors', () => {
  const error = createAiHttpError(400, { error: 'Введіть запит.' }, 'fallback')

  assert.equal(getAiRequestError(error, 'fallback'), 'Введіть запит.')
})
