import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getRecommendations, addUserContent } from '../api/user'
import type { RecommendResponse, RecItem } from '../api/types'
import { Spinner } from '../components/Spinner'
import { useLibrary } from '../state/LibraryContext'
export function RecommendationsPage() {
  const [data, setData] = useState<RecommendResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { refresh: refreshLibrary } = useLibrary()
  async function load() {
    setError(null)
    setLoading(true)
    try {
      const resp = await getRecommendations()
      setData(resp)
    } catch (err: any) {
      setError(
        err?.response?.data?.error ?? 'Не удалось загрузить рекомендации',
      )
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    void load()
  }, [])
  const sections = data?.sections ?? []
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className='card'>
        <div className='row' style={{ alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>Рекомендации</h2>
          <div className='spacer' />
          <button className='btn' onClick={() => void load()}>
            Обновить
          </button>
        </div>
      </div>
      {error && <div className='error'>{error}</div>}
      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Spinner />
          <span className='muted'>Загрузка рекомендаций...</span>
        </div>
      ) : sections.length > 0 ? (
        sections.map((sec, idx) => (
          <RecRow
            key={idx}
            title={sec.title}
            items={sec.items}
            onAdded={refreshLibrary}
          />
        ))
      ) : !error ? (
        <div className='muted' style={{ textAlign: 'center', padding: 40 }}>
          Добавьте просмотренные фильмы, чтобы получить персональные
          рекомендации.
        </div>
      ) : null}
    </div>
  )
}
function RecRow({
  title,
  items,
  onAdded,
}: {
  title: string
  items: RecItem[]
  onAdded: () => void
}) {
  if (items.length === 0) return null
  return (
    <div
      className='card'
      style={{ padding: '16px 0 16px 16px', overflow: 'hidden' }}
    >
      <h3 style={{ margin: '0 0 12px 0', fontSize: 16 }}>{title}</h3>
      <div className='rec-scroll-row'>
        {items.map((item) => (
          <RecCard key={item.id} item={item} onAdded={onAdded} />
        ))}
      </div>
    </div>
  )
}
function RecCard({ item, onAdded }: { item: RecItem; onAdded: () => void }) {
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(false)
  const posterUrl = item.poster_path
    ? `https://image.tmdb.org/t/p/w300${item.poster_path}`
    : undefined
  const handleAdd = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (adding || added) return
    setAdding(true)
    try {
      const ct = item.media_type === 'tv' ? 'series' : 'movie'
      await addUserContent({
        content_type: ct as 'movie' | 'series',
        content_id: item.id,
        status: 'planned',
        rating: 0,
        review: '',
      })
      setAdded(true)
      onAdded()
    } catch {
    } finally {
      setAdding(false)
    }
  }
  const handleClick = () => {
    const route =
      item.media_type === 'tv' ? `/series/${item.id}` : `/movie/${item.id}`
    navigate(route)
  }
  return (
    <div
      onClick={handleClick}
      style={{
        flexShrink: 0,
        width: 150,
        cursor: 'pointer',
        position: 'relative',
      }}
    >
      {posterUrl ? (
        <img
          src={posterUrl}
          alt={item.title}
          style={{
            width: 150,
            height: 225,
            borderRadius: 8,
            objectFit: 'cover',
            display: 'block',
          }}
        />
      ) : (
        <div
          style={{
            width: 150,
            height: 225,
            borderRadius: 8,
            background: 'rgba(255,255,255,0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(255,255,255,0.3)',
            fontSize: 14,
          }}
        >
          Нет постера
        </div>
      )}
      {/* Quick add button */}
      <button
        onClick={handleAdd}
        disabled={adding || added}
        style={{
          position: 'absolute',
          top: 6,
          right: 6,
          width: 30,
          height: 30,
          borderRadius: '50%',
          border: 'none',
          background: added ? '#34d399' : 'rgba(0,0,0,0.7)',
          color: '#fff',
          fontSize: 18,
          cursor: added ? 'default' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          lineHeight: 1,
        }}
        title={
          added ? 'Добавлено в запланированное' : 'Добавить в запланированное'
        }
      >
        {added ? '✓' : '+'}
      </button>
      <div style={{ marginTop: 6 }}>
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {item.title}
        </div>
        <div className='muted' style={{ fontSize: 12 }}>
          {item.year > 0 ? item.year : ''}
          {item.rating > 0 ? ` · ★ ${item.rating.toFixed(1)}` : ''}
        </div>
      </div>
    </div>
  )
}
