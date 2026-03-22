import type { Series } from '../api/types'
import type { ReactNode } from 'react'
export function SeriesCard({
  series,
  action,
}: {
  series: Series
  action?: ReactNode
}) {
  const posterUrl =
    series.poster_path && series.poster_path !== ''
      ? series.poster_path.startsWith('http')
        ? series.poster_path
        : `https://image.tmdb.org/t/p/w300${series.poster_path}`
      : undefined
  const displayYear =
    series.year ||
    (series.first_air_date ? parseInt(series.first_air_date) : null)
  return (
    <div className='card movie-card'>
      <div className='row' style={{ alignItems: 'flex-start' }}>
        <div className='movie-card__poster'>
          {posterUrl ? (
            <img src={posterUrl} alt={series.title || series.name} />
          ) : (
            <div className='movie-card__poster--empty'>Нет постера</div>
          )}
        </div>
        <div className='movie-card__content'>
          <div className='movie-card__header'>
            <div className='movie-card__title'>
              {series.title || series.name}{' '}
              {displayYear ? (
                <span className='muted'>({displayYear})</span>
              ) : null}
            </div>
            <span className='movie-card__badge'>Сериал</span>
          </div>
          <div className='muted movie-card__genre'>
            {series.genre ? series.genre : 'Жанр: (нет данных)'}
          </div>
          {series.number_of_seasons || series.number_of_episodes ? (
            <div className='muted' style={{ marginTop: 6, fontSize: 13 }}>
              {series.number_of_seasons ? (
                <div>📺 Сезонов: {series.number_of_seasons}</div>
              ) : null}
              {series.number_of_episodes ? (
                <div>🎬 Эпизодов: {series.number_of_episodes}</div>
              ) : null}
            </div>
          ) : null}
          {series.rating ? (
            <div className='muted movie-card__rating'>
              ⭐ {series.rating.toFixed(1)} / 10
            </div>
          ) : null}
        </div>
      </div>
      {action ? <div className='movie-card__action'>{action}</div> : null}
    </div>
  )
}
