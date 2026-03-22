import { useEffect, useState } from 'react'
import { getStatistics } from '../api/user'
import type { UserStatistics } from '../api/types'
import { AnalyticsCharts } from '../components/AnalyticsCharts'
import { Spinner } from '../components/Spinner'
export function AnalyticsPage() {
  const [stats, setStats] = useState<UserStatistics | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function load() {
    setError(null)
    setLoading(true)
    try {
      const data = await getStatistics()
      setStats(data)
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Не удалось загрузить статистику')
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    void load()
  }, [])
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className='card'>
        <div className='row' style={{ alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0 }}>Аналитика</h2>
            <div className='muted' style={{ fontSize: 13, marginTop: 4 }}>
              Статистика на основе просмотренных фильмов
            </div>
          </div>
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
          <span className='muted'>Загрузка статистики...</span>
        </div>
      ) : stats && stats.total_watched > 0 ? (
        <AnalyticsCharts stats={stats} />
      ) : !error ? (
        <div className='muted' style={{ textAlign: 'center', padding: 40 }}>
          Добавьте просмотренные фильмы, чтобы увидеть аналитику.
        </div>
      ) : null}
    </div>
  )
}
