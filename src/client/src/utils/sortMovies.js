const titleCollator = new Intl.Collator('uk', { sensitivity: 'base' })

export function sortMoviesByTitle(movies) {
  return [...movies].sort((first, second) =>
    titleCollator.compare(first.title, second.title),
  )
}
