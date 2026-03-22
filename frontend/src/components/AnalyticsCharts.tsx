import { useNavigate } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { FavoritePerson, UserStatistics } from '../api/types'
const COLORS = [
  '#60a5fa',
  '#a78bfa',
  '#f472b6',
  '#facc15',
  '#34d399',
  '#fb923c',
  '#38bdf8',
  '#e879f9',
  '#4ade80',
  '#f87171',
]
export function AnalyticsCharts({ stats }: { stats: UserStatistics }) {
  const navigate = useNavigate()
  const byGenre = stats.by_genre ?? []
  const byMonth = [...(stats.by_month ?? [])].sort((a, b) =>
    a.month.localeCompare(b.month),
  )
  const histogram = stats.rating_histogram ?? []
  const timeline = stats.monthly_timeline ?? []
  const topActors = stats.top_actors ?? []
  const topDirectors = stats.top_directors ?? []
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Counters row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 16,
        }}
      >
        <CounterCard label='Всего в библиотеке' value={stats.total_items} />
        <CounterCard label='Просмотрено' value={stats.total_watched} />
        <CounterCard label='Запланировано' value={stats.total_planned} />
        <CounterCard
          label='Средняя оценка'
          value={
            stats.average_rating > 0 ? stats.average_rating.toFixed(1) : '—'
          }
        />
      </div>
      {/* Favorite persons */}
      {(topActors.length > 0 || topDirectors.length > 0) && (
        <div className='card'>
          <h3 style={{ marginTop: 0 }}>Любимые персоны</h3>
          {topActors.length > 0 && (
            <>
              <h4
                style={{ margin: '12px 0 8px', color: 'rgba(255,255,255,0.7)' }}
              >
                Актёры
              </h4>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {topActors.map((p) => (
                  <PersonMiniCard
                    key={p.id}
                    person={p}
                    onClick={() => navigate(`/person/${p.id}`)}
                  />
                ))}
              </div>
            </>
          )}
          {topDirectors.length > 0 && (
            <>
              <h4
                style={{ margin: '16px 0 8px', color: 'rgba(255,255,255,0.7)' }}
              >
                Режиссёры
              </h4>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {topDirectors.map((p) => (
                  <PersonMiniCard
                    key={p.id}
                    person={p}
                    onClick={() => navigate(`/person/${p.id}`)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
      {/* Charts grid */}
      <div
        className='grid'
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))' }}
      >
        {/* Genre Pie Chart */}
        <div className='card'>
          <h3 style={{ marginTop: 0 }}>Жанры</h3>
          {byGenre.length > 0 ? (
            <div style={{ height: 300 }}>
              <ResponsiveContainer width='100%' height='100%'>
                <PieChart>
                  <Pie
                    data={byGenre}
                    dataKey='count'
                    nameKey='genre'
                    cx='50%'
                    cy='50%'
                    outerRadius={100}
                    label={({ genre, percent }) =>
                      `${genre} ${(percent * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {byGenre.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: '#1e293b',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: 8,
                      color: '#fff',
                    }}
                    itemStyle={{ color: '#fff' }}
                    labelStyle={{ color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className='muted'>Нет данных по жанрам</div>
          )}
        </div>
        {/* Rating Histogram */}
        <div className='card'>
          <h3 style={{ marginTop: 0 }}>Распределение оценок</h3>
          {histogram.some((b) => b.count > 0) ? (
            <div style={{ height: 300 }}>
              <ResponsiveContainer width='100%' height='100%'>
                <BarChart data={histogram}>
                  <CartesianGrid stroke='rgba(255,255,255,0.08)' />
                  <XAxis
                    dataKey='rating'
                    stroke='rgba(255,255,255,0.7)'
                    label={{
                      value: 'Оценка',
                      position: 'insideBottom',
                      offset: -5,
                      fill: 'rgba(255,255,255,0.5)',
                    }}
                  />
                  <YAxis stroke='rgba(255,255,255,0.7)' allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      background: '#1e293b',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: 8,
                      color: '#fff',
                    }}
                    formatter={(value: number) => [value, 'Количество']}
                    labelFormatter={(label) => `Оценка: ${label}`}
                  />
                  <Bar
                    dataKey='count'
                    name='Количество'
                    fill='#a78bfa'
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className='muted'>Нет оценок</div>
          )}
        </div>
        {/* Monthly Timeline */}
        <div className='card'>
          <h3 style={{ marginTop: 0 }}>Активность по месяцам</h3>
          {timeline.length > 0 ? (
            <div style={{ height: 300 }}>
              <ResponsiveContainer width='100%' height='100%'>
                <LineChart data={timeline}>
                  <CartesianGrid stroke='rgba(255,255,255,0.08)' />
                  <XAxis dataKey='month' stroke='rgba(255,255,255,0.7)' />
                  <YAxis stroke='rgba(255,255,255,0.7)' allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      background: '#1e293b',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: 8,
                      color: '#fff',
                    }}
                    formatter={(value: number) => [value, 'Добавлено']}
                    labelFormatter={(label) => `Месяц: ${label}`}
                  />
                  <Legend />
                  <Line
                    type='monotone'
                    dataKey='count'
                    name='Добавлено'
                    stroke='#60a5fa'
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className='muted'>Нет данных</div>
          )}
        </div>
        {/* Average Rating by Month */}
        <div className='card'>
          <h3 style={{ marginTop: 0 }}>Средняя оценка по месяцам</h3>
          {byMonth.length > 0 ? (
            <div style={{ height: 300 }}>
              <ResponsiveContainer width='100%' height='100%'>
                <LineChart data={byMonth}>
                  <CartesianGrid stroke='rgba(255,255,255,0.08)' />
                  <XAxis dataKey='month' stroke='rgba(255,255,255,0.7)' />
                  <YAxis domain={[0, 10]} stroke='rgba(255,255,255,0.7)' />
                  <Tooltip
                    contentStyle={{
                      background: '#1e293b',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: 8,
                      color: '#fff',
                    }}
                    formatter={(value: number) => [
                      value.toFixed(1),
                      'Средняя оценка',
                    ]}
                    labelFormatter={(label) => `Месяц: ${label}`}
                  />
                  <Legend />
                  <Line
                    type='monotone'
                    dataKey='average_score'
                    name='Средняя оценка'
                    stroke='#a78bfa'
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className='muted'>Нет данных</div>
          )}
        </div>
      </div>
    </div>
  )
}
function CounterCard({
  label,
  value,
}: {
  label: string
  value: string | number
}) {
  return (
    <div className='card' style={{ textAlign: 'center', padding: '20px 16px' }}>
      <div style={{ fontSize: 32, fontWeight: 700, color: '#60a5fa' }}>
        {value}
      </div>
      <div className='muted' style={{ marginTop: 6, fontSize: 14 }}>
        {label}
      </div>
    </div>
  )
}
function PersonMiniCard({
  person,
  onClick,
}: {
  person: FavoritePerson
  onClick: () => void
}) {
  const imgSrc = person.profile_path
    ? `https://image.tmdb.org/t/p/w185${person.profile_path}`
    : undefined
  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '8px 12px',
        background: 'rgba(255,255,255,0.05)',
        borderRadius: 10,
        cursor: 'pointer',
        transition: 'background 0.2s',
        minWidth: 180,
      }}
      onMouseEnter={(e) =>
        (e.currentTarget.style.background = 'rgba(255,255,255,0.12)')
      }
      onMouseLeave={(e) =>
        (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')
      }
    >
      {imgSrc ? (
        <img
          src={imgSrc}
          alt={person.name}
          style={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            objectFit: 'cover',
          }}
        />
      ) : (
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 18,
            color: 'rgba(255,255,255,0.5)',
          }}
        >
          👤
        </div>
      )}
      <div>
        <div style={{ fontWeight: 600, fontSize: 14 }}>{person.name}</div>
        <div className='muted' style={{ fontSize: 12 }}>
          {person.count} {declProjects(person.count)}
        </div>
      </div>
    </div>
  )
}
function declProjects(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 19) return 'проектов'
  if (mod10 === 1) return 'проект'
  if (mod10 >= 2 && mod10 <= 4) return 'проекта'
  return 'проектов'
}
