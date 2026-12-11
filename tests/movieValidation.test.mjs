import assert from 'node:assert/strict'
import test from 'node:test'
import { validateMovieInput } from '../src/server/validation/movieInput.js'

test('accepts a one-character title with the first supported status', () => {
  // Arrange
  const movieInput = { title: 'A', status: 'хочу подивитися' }

  // Act
  const validationError = validateMovieInput(movieInput)

  // Assert
  assert.equal(validationError, null)
})

test('accepts a trimmed title with the other supported status', () => {
  // Arrange
  const movieInput = {
    title: ' Arrival ',
    genre: 'Science fiction',
    status: 'переглянуто',
    review: 'A thoughtful story.',
  }

  // Act
  const validationError = validateMovieInput(movieInput)

  // Assert
  assert.equal(validationError, null)
})

test('rejects a whitespace-only title with a title error', () => {
  // Arrange
  const movieInput = { title: '   ', status: 'переглянуто' }

  // Act
  const validationError = validateMovieInput(movieInput)

  // Assert
  assert.equal(validationError, 'Поле title обов’язкове.')
})

test('rejects an unsupported status with a status error', () => {
  // Arrange
  const movieInput = { title: 'Arrival', status: 'у процесі' }

  // Act
  const validationError = validateMovieInput(movieInput)

  // Assert
  assert.equal(
    validationError,
    'Поле status має бути "хочу подивитися" або "переглянуто".',
  )
})

test('rejects null and array payloads as non-object movie data', () => {
  // Arrange
  const invalidInputs = [null, []]
  const expectedError = 'Тіло запиту має бути об’єктом із даними фільму.'

  // Act
  const validationErrors = invalidInputs.map(validateMovieInput)

  // Assert
  assert.deepEqual(validationErrors, [expectedError, expectedError])
})
