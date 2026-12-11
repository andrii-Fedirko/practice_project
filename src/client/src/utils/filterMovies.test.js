import assert from 'node:assert/strict'
import test from 'node:test'
import { filterMoviesByStatus } from './filterMovies.js'

const movies = [
  { title: 'Перший', status: 'переглянуто' },
  { title: 'Другий', status: 'хочу подивитися' },
]

test('filters movies by status without changing the source list', () => {
  assert.deepEqual(filterMoviesByStatus(movies, 'переглянуто'), [movies[0]])
  assert.deepEqual(filterMoviesByStatus(movies, 'хочу подивитися'), [movies[1]])
  assert.deepEqual(filterMoviesByStatus(movies, 'all'), movies)
  assert.deepEqual(movies.map((movie) => movie.title), ['Перший', 'Другий'])
})
