import assert from 'node:assert/strict'
import test from 'node:test'
import { sortMoviesByTitle } from '../src/client/src/utils/sortMovies.js'

test('sorts titles by Ukrainian alphabetical order without mutating input', () => {
  // Arrange
  const movies = [
    { title: 'Яблуко' },
    { title: 'бета' },
    { title: 'Альфа' },
  ]
  const originalMovies = [...movies]

  // Act
  const sortedMovies = sortMoviesByTitle(movies)

  // Assert
  assert.deepEqual(
    sortedMovies.map((movie) => movie.title),
    ['Альфа', 'бета', 'Яблуко'],
  )
  assert.deepEqual(movies, originalMovies)
  assert.notStrictEqual(sortedMovies, movies)
})
