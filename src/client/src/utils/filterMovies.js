export function filterMoviesByStatus(movies, status) {
  return status === 'all'
    ? [...movies]
    : movies.filter((movie) => movie.status === status)
}
