import { useState } from 'react'
import type { UserContent } from '../api/types'
type Props = {
  items: UserContent[]
  onUpdate: (
    id: number,
    input: { status: UserContent['status']; rating: number; review: string },
  ) => Promise<void>
}
export function LibraryList({ items, onUpdate }: Props) {
  if (items.length === 0) {
    return (
      <div className='muted'>
        Пока нет фильмов. Перейдите в Поиск и добавьте фильм.
      </div>
    )
  }
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {items.map((it) => (
        <LibraryItemRow key={it.id} item={it} onUpdate={onUpdate} />
      ))}
    </div>
  )
}
function LibraryItemRow({
  item,
  onUpdate,
}: {
  item: UserContent
  onUpdate: Props['onUpdate']
}) {
  const [status, setStatus] = useState<UserContent['status']>(item.status)
  const [rating, setRating] = useState<number>(item.rating ?? 0)
  const [review, setReview] = useState<string>(item.review ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <div className='card'>
      <div className='row'>
        <div style={{ fontWeight: 700 }}>
          {item.content_type.toUpperCase()} #{item.content_id}
        </div>
        <div className='spacer' />
        <div className='muted'>ID записи: {item.id}</div>
      </div>
      <div className='grid' style={{ marginTop: 12 }}>
        <div>
          <label>Статус</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as any)}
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
        <div style={{ gridColumn: '1 / -1' }}>
          <label>Отзыв</label>
          <textarea
            value={review}
            onChange={(e) => setReview(e.target.value)}
          />
        </div>
      </div>
      {error ? (
        <div className='error' style={{ marginTop: 10 }}>
          {error}
        </div>
      ) : null}
      <div className='row' style={{ marginTop: 12 }}>
        <button
          className='btn primary'
          disabled={saving}
          onClick={async () => {
            setError(null)
            setSaving(true)
            try {
              await onUpdate(item.id, { status, rating, review })
            } catch (err: any) {
              setError(err?.response?.data?.error ?? 'Не удалось обновить')
            } finally {
              setSaving(false)
            }
          }}
        >
          {saving ? 'Сохранение...' : 'Сохранить'}
        </button>
        <div className='muted'>
          Подсказка: отметьте как «Просмотрено», чтобы аналитика учитывала.
        </div>
      </div>
    </div>
  )
}
