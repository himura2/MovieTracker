import type { Movie } from '../api/types'
import type { ReactNode } from 'react'
export function MovieCard({
  movie,
  action,
}: {
  movie: Movie
  action?: ReactNode
}) {
  const posterUrl =
    movie.poster_path && movie.poster_path !== ''
      ? movie.poster_path.startsWith('http')
        ? movie.poster_path
        : `https://image.tmdb.org/t/p/w300${movie.poster_path}`
      : undefined
  return (
    <div className='card movie-card'>
      <div className='row' style={{ alignItems: 'flex-start' }}>
        <div className='movie-card__poster'>
          {posterUrl ? (
            <img src={posterUrl} alt={movie.title} />
          ) : (
            <div className='movie-card__poster--empty'>Нет постера</div>
          )}
        </div>
        <div className='movie-card__content'>
          <div className='movie-card__header'>
            <div className='movie-card__title'>
              {movie.title}{' '}
              {movie.year ? (
                <span className='muted'>({movie.year})</span>
              ) : null}
            </div>
            {movie.type ? (
              <span className='movie-card__badge'>
                {movie.type === 'movie' ? 'Фильм' : 'Сериал'}
              </span>
            ) : null}
          </div>
          <div className='muted movie-card__genre'>
            {movie.genre ? movie.genre : 'Жанр: (нет данных)'}
          </div>
          {movie.rating ? (
            <div className='muted movie-card__rating'>
              ⭐ {movie.rating.toFixed(1)} / 10
            </div>
          ) : null}
        </div>
      </div>
      {action ? <div className='movie-card__action'>{action}</div> : null}
    </div>
  )
}
