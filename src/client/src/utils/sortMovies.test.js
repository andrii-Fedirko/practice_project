import assert from 'node:assert/strict'
import test from 'node:test'
import { sortMoviesByTitle } from './sortMovies.js'

test('sorts titles using Ukrainian locale and ignores case', () => {
  const movies = [
    { title: 'Яблуко' },
    { title: 'бета' },
    { title: 'Альфа' },
    { title: 'БЕТА' },
  ]

  assert.deepEqual(
    sortMoviesByTitle(movies).map((movie) => movie.title),
    ['Альфа', 'бета', 'БЕТА', 'Яблуко'],
  )
  assert.deepEqual(movies.map((movie) => movie.title), [
    'Яблуко',
    'бета',
    'Альфа',
    'БЕТА',
  ])
})
