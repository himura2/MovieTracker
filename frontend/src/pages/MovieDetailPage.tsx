import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { getMovieById, getSeriesById } from '../api/content'
import { addUserContent } from '../api/user'
import type { MovieDetail } from '../api/types'
import { Spinner } from '../components/Spinner'
import { useLibrary, isInLibrary } from '../state/LibraryContext'
export function MovieDetailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { id } = useParams<{ id: string }>()
  const [movie, setMovie] = useState<MovieDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const { libraryKeys, refresh } = useLibrary()
  const contentType = location.pathname.startsWith('/series/')
    ? 'series'
    : location.pathname.startsWith('/person/')
      ? 'person'
      : 'movie'
  useEffect(() => {
    if (!id) return
    setLoading(true)
    setError(null)
    const fetchFn = contentType === 'series' ? getSeriesById : getMovieById
    fetchFn(Number(id))
      .then((data) => setMovie(data as MovieDetail))
      .catch((err: any) =>
        setError(err?.response?.data?.error ?? 'Не удалось загрузить'),
      )
      .finally(() => setLoading(false))
  }, [id, contentType])
  if (!id) {
    return <div className='muted'>Фильм не выбран.</div>
  }
  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Spinner />
        <span className='muted'>Загрузка...</span>
      </div>
    )
  }
  if (error) {
    return <div className='error'>{error}</div>
  }
  if (!movie) {
    return <div className='muted'>Нет данных.</div>
  }
  const posterUrl = movie.poster_path
    ? movie.poster_path.startsWith('http')
      ? movie.poster_path
      : `https://image.tmdb.org/t/p/w500${movie.poster_path}`
    : undefined
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <button className='btn' onClick={() => navigate(-1)}>
        Назад
      </button>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 240px) 1fr',
          gap: 20,
          alignItems: 'flex-start',
        }}
      >
        {posterUrl ? (
          <img
            src={posterUrl}
            alt={movie.title}
            style={{
              width: '100%',
              maxWidth: 240,
              borderRadius: 12,
              objectFit: 'cover',
              alignSelf: 'start',
            }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              maxWidth: 240,
              height: 360,
              borderRadius: 12,
              background: 'rgba(255,255,255,0.04)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'rgba(255,255,255,0.65)',
            }}
          >
            Нет постера
          </div>
        )}
        <div className='card' style={{ padding: 18 }}>
          <h2 style={{ marginTop: 0 }}>{movie.title}</h2>
          {movie.original_title && movie.original_title !== movie.title ? (
            <div className='muted'>({movie.original_title})</div>
          ) : null}
          <div className='muted' style={{ marginTop: 6 }}>
            {movie.type ? (movie.type === 'movie' ? 'Фильм' : 'Сериал') : null}
            {movie.year ? ` • ${movie.year}` : null}
            {movie.rating
              ? ` • Рейтинг TMDB: ${movie.rating.toFixed(1)} / 10`
              : null}
          </div>
          <div style={{ marginTop: 14, marginBottom: 14 }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>Описание</div>
            <div>{movie.description || 'Нет описания.'}</div>
          </div>
          {movie.genres && movie.genres.length ? (
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>Жанры</div>
              <div className='muted'>{movie.genres.join(', ')}</div>
            </div>
          ) : null}
          {movie.cast && movie.cast.length ? (
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>
                В главных ролях
              </div>
              <div className='muted'>{movie.cast.join(', ')}</div>
            </div>
          ) : null}
          {movie.director ? (
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>Режиссер</div>
              <div className='muted'>{movie.director}</div>
            </div>
          ) : null}
          {movie.writers && movie.writers.length ? (
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>Сценаристы</div>
              <div className='muted'>{movie.writers.join(', ')}</div>
            </div>
          ) : null}
          {isInLibrary(
            libraryKeys,
            contentType === 'series' ? 'series' : 'movie',
            movie.id,
          ) ? (
            <button className='btn' disabled style={{ opacity: 0.7 }}>
              Уже в библиотеке
            </button>
          ) : (
            <button
              className='btn primary'
              disabled={saving}
              onClick={async () => {
                setSaving(true)
                try {
                  await addUserContent({
                    content_type: contentType === 'series' ? 'series' : 'movie',
                    content_id: movie.id,
                    status: 'planned',
                    rating: 0,
                    review: '',
                  })
                  await refresh()
                  navigate('/library')
                } catch (e: any) {
                  setError(e?.response?.data?.error ?? 'Не удалось добавить')
                } finally {
                  setSaving(false)
                }
              }}
            >
              {saving ? 'Сохраняем...' : 'Добавить в библиотеку'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
