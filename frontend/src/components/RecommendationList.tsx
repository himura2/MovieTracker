import type { Movie } from '../api/types'
import { MovieCard } from './MovieCard'
export function RecommendationList({ movies }: { movies: Movie[] }) {
  if (movies.length === 0) {
    return (
      <div className='muted'>
        Пока нет рекомендаций. Добавьте просмотренные фильмы с оценками, чтобы
        система научилась вашим предпочтениям.
      </div>
    )
  }
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {movies.map((m) => (
        <MovieCard key={m.id} movie={m} />
      ))}
    </div>
  )
}
