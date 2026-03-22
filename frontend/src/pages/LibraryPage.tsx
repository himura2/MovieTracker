import { useEffect, useMemo, useState } from 'react'
import {
  listUserContent,
  updateUserContent,
  deleteUserContent,
} from '../api/user'
import type { UserContent } from '../api/types'
import { useNavigate } from 'react-router-dom'
import { useLibrary } from '../state/LibraryContext'
const STATUS_LABELS: Record<UserContent['status'], string> = {
  planned: 'Запланировано',
  watching: 'Смотрю',
  watched: 'Просмотрено',
  dropped: 'Брошено',
}
const TABS = [
  { key: 'all', label: 'Все' },
  { key: 'watched', label: 'Просмотрено' },
  { key: 'planned', label: 'Запланировано' },
  { key: 'watching', label: 'Смотрю' },
  { key: 'dropped', label: 'Брошено' },
] as const
type TabKey = (typeof TABS)[number]['key']
export function LibraryPage() {
  const [items, setItems] = useState<UserContent[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<TabKey>('all')
  const [editItem, setEditItem] = useState<UserContent | null>(null)
  const navigate = useNavigate()
  const { refresh: refreshLibrary } = useLibrary()
  async function load() {
    setError(null)
    setLoading(true)
    try {
      const data = await listUserContent()
      setItems([...data].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)))
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Не удалось загрузить библиотеку')
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    void load()
  }, [])
  const filtered = useMemo(() => {
    if (tab === 'all') return items
    return items.filter((it) => it.status === tab)
  }, [items, tab])
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Header */}
      <div className='card'>
        <div className='row' style={{ alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>Моя библиотека</h2>
          <div className='spacer' />
          <button className='btn' onClick={() => void load()}>
            Обновить
          </button>
        </div>
      </div>
      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`btn${tab === t.key ? ' primary' : ''}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
            {t.key !== 'all' && (
              <span style={{ marginLeft: 6, opacity: 0.6 }}>
                {items.filter((i) => i.status === t.key).length}
              </span>
            )}
            {t.key === 'all' && (
              <span style={{ marginLeft: 6, opacity: 0.6 }}>
                {items.length}
              </span>
            )}
          </button>
        ))}
      </div>
      {error && <div className='error'>{error}</div>}
      {loading ? (
        <div className='muted'>Загрузка...</div>
      ) : filtered.length === 0 ? (
        <div className='muted' style={{ textAlign: 'center', padding: 40 }}>
          {items.length === 0
            ? 'Библиотека пуста. Перейдите в Поиск и добавьте фильм или сериал.'
            : 'Нет элементов с таким статусом.'}
        </div>
      ) : (
        <div className='grid'>
          {filtered.map((item) => (
            <LibraryCard
              key={item.id}
              item={item}
              onEdit={() => setEditItem(item)}
              onNavigate={() => {
                const path =
                  item.content_type === 'series'
                    ? `/series/${item.content_id}`
                    : `/movie/${item.content_id}`
                navigate(path)
              }}
            />
          ))}
        </div>
      )}
      {/* Edit Modal */}
      {editItem && (
        <EditModal
          item={editItem}
          onClose={() => setEditItem(null)}
          onSave={async (id, input) => {
            await updateUserContent(id, input)
            setEditItem(null)
            await load()
            await refreshLibrary()
          }}
          onDelete={async (id) => {
            await deleteUserContent(id)
            setEditItem(null)
            await load()
            await refreshLibrary()
          }}
        />
      )}
    </div>
  )
}
/* ── Library Card ── */
function LibraryCard({
  item,
  onEdit,
  onNavigate,
}: {
  item: UserContent
  onEdit: () => void
  onNavigate: () => void
}) {
  const posterUrl = item.poster_path
    ? `https://image.tmdb.org/t/p/w300${item.poster_path}`
    : null
  return (
    <div
      className='card'
      style={{
        padding: 0,
        overflow: 'hidden',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Poster area */}
      <div
        onClick={onNavigate}
        style={{
          width: '100%',
          aspectRatio: '2/3',
          background: 'rgba(255,255,255,0.04)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {posterUrl ? (
          <img
            src={posterUrl}
            alt={item.title ?? ''}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'rgba(255,255,255,0.4)',
              fontSize: 13,
              textAlign: 'center',
              padding: 12,
            }}
          >
            Нет постера
          </div>
        )}
        {/* Status badge */}
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(4px)',
            padding: '3px 8px',
            borderRadius: 6,
            fontSize: 11,
            fontWeight: 600,
          }}
        >
          {STATUS_LABELS[item.status]}
        </div>
        {/* Rating badge */}
        {item.rating > 0 && (
          <div
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              background: 'rgba(0,0,0,0.7)',
              backdropFilter: 'blur(4px)',
              padding: '3px 8px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              color: '#facc15',
            }}
          >
            ★ {item.rating}
          </div>
        )}
        {/* Content type badge */}
        <div
          style={{
            position: 'absolute',
            bottom: 8,
            right: 8,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(4px)',
            padding: '3px 8px',
            borderRadius: 6,
            fontSize: 11,
            textTransform: 'uppercase',
          }}
        >
          {item.content_type === 'series' ? 'Сериал' : 'Фильм'}
        </div>
      </div>
      {/* Info area */}
      <div style={{ padding: '10px 12px' }}>
        <div
          onClick={onNavigate}
          style={{
            fontWeight: 700,
            fontSize: 14,
            lineHeight: 1.3,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            marginBottom: 4,
          }}
        >
          {item.title || `${item.content_type} #${item.content_id}`}
        </div>
        {item.year ? (
          <div className='muted' style={{ fontSize: 12, marginBottom: 6 }}>
            {item.year}
            {item.genre ? ` · ${item.genre}` : ''}
          </div>
        ) : null}
        <button
          className='btn primary'
          style={{ width: '100%', fontSize: 12, padding: '6px 8px' }}
          onClick={(e) => {
            e.stopPropagation()
            onEdit()
          }}
        >
          Редактировать
        </button>
      </div>
    </div>
  )
}
/* ── Edit Modal ── */
function EditModal({
  item,
  onClose,
  onSave,
  onDelete,
}: {
  item: UserContent
  onClose: () => void
  onSave: (
    id: number,
    input: { status: UserContent['status']; rating: number; review: string },
  ) => Promise<void>
  onDelete: (id: number) => Promise<void>
}) {
  const [status, setStatus] = useState<UserContent['status']>(item.status)
  const [rating, setRating] = useState(item.rating ?? 0)
  const [review, setReview] = useState(item.review ?? '')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: 20,
      }}
    >
      <div
        className='card'
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 440,
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
      >
        <h3 style={{ marginTop: 0, marginBottom: 12 }}>
          {item.title || `${item.content_type} #${item.content_id}`}
        </h3>
        <div style={{ display: 'grid', gap: 12 }}>
          <div>
            <label>Статус</label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as UserContent['status'])
              }
            >
              <option value='planned'>Запланировано</option>
              <option value='watching'>Смотрю</option>
              <option value='watched'>Просмотрено</option>
              <option value='dropped'>Брошено</option>
            </select>
          </div>
          <div>
            <label>Оценка (1–10)</label>
            <input
              type='number'
              min={0}
              max={10}
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
            />
          </div>
          <div>
            <label>Отзыв</label>
            <textarea
              value={review}
              onChange={(e) => setReview(e.target.value)}
            />
          </div>
        </div>
        {error && (
          <div className='error' style={{ marginTop: 10 }}>
            {error}
          </div>
        )}
        <div
          style={{
            display: 'flex',
            gap: 8,
            marginTop: 16,
            flexWrap: 'wrap',
          }}
        >
          <button
            className='btn primary'
            disabled={saving}
            onClick={async () => {
              setError(null)
              setSaving(true)
              try {
                await onSave(item.id, { status, rating, review })
              } catch (err: any) {
                setError(err?.response?.data?.error ?? 'Не удалось сохранить')
              } finally {
                setSaving(false)
              }
            }}
          >
            {saving ? 'Сохранение...' : 'Сохранить'}
          </button>
          <button className='btn' onClick={onClose}>
            Отмена
          </button>
          <div style={{ flex: 1 }} />
          <button
            className='btn danger'
            disabled={deleting}
            onClick={async () => {
              if (!confirm('Удалить из библиотеки?')) return
              setError(null)
              setDeleting(true)
              try {
                await onDelete(item.id)
              } catch (err: any) {
                setError(err?.response?.data?.error ?? 'Не удалось удалить')
              } finally {
                setDeleting(false)
              }
            }}
          >
            {deleting ? 'Удаление...' : 'Удалить'}
          </button>
        </div>
      </div>
    </div>
  )
}
