import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getPersonById } from '../api/content'
import type { PersonDetail } from '../api/types'
import { Spinner } from '../components/Spinner'
const departmentMap: Record<string, string> = {
  Acting: 'Актёр',
  Directing: 'Режиссёр',
  Writing: 'Сценарист',
  Production: 'Продюсер',
  Camera: 'Оператор',
  Editing: 'Монтажёр',
  Sound: 'Звукорежиссёр',
  Art: 'Художник',
  'Costume & Make-Up': 'Костюмер / Гримёр',
  'Visual Effects': 'Визуальные эффекты',
  Crew: 'Съёмочная группа',
}
function translateDepartment(dept: string): string {
  return departmentMap[dept] ?? dept
}
function formatDate(dateStr?: string): string {
  if (!dateStr) return ''
  const parts = dateStr.split('-')
  if (parts.length !== 3) return dateStr
  return `${parts[2]}.${parts[1]}.${parts[0]}`
}
export function PersonDetailPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const [person, setPerson] = useState<PersonDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (!id) return
    setLoading(true)
    setError(null)
    getPersonById(Number(id))
      .then((data) => setPerson(data))
      .catch((err: any) =>
        setError(err?.response?.data?.error ?? 'Не удалось загрузить'),
      )
      .finally(() => setLoading(false))
  }, [id])
  if (!id) {
    return <div className='muted'>Человек не выбран.</div>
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
  if (!person) {
    return <div className='muted'>Нет данных.</div>
  }
  const profileUrl = person.profile_path
    ? person.profile_path.startsWith('http')
      ? person.profile_path
      : `https://image.tmdb.org/t/p/w500${person.profile_path}`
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
        {profileUrl ? (
          <img
            src={profileUrl}
            alt={person.name}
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
            Нет фото
          </div>
        )}
        <div className='card' style={{ padding: 18 }}>
          <h2 style={{ marginTop: 0 }}>{person.name}</h2>
          <div className='muted' style={{ marginTop: 4 }}>
            {translateDepartment(person.known_for_department ?? '')}
          </div>
          {person.birthday ? (
            <div style={{ marginTop: 12 }}>
              <span style={{ fontWeight: 600 }}>Дата рождения: </span>
              <span className='muted'>{formatDate(person.birthday)}</span>
            </div>
          ) : null}
          {person.deathday ? (
            <div style={{ marginTop: 6 }}>
              <span style={{ fontWeight: 600 }}>Дата смерти: </span>
              <span className='muted'>{formatDate(person.deathday)}</span>
            </div>
          ) : null}
          {person.place_of_birth ? (
            <div style={{ marginTop: 6 }}>
              <span style={{ fontWeight: 600 }}>Место рождения: </span>
              <span className='muted'>{person.place_of_birth}</span>
            </div>
          ) : null}
          {person.biography ? (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>Биография</div>
              <div style={{ whiteSpace: 'pre-line' }}>{person.biography}</div>
            </div>
          ) : null}
        </div>
      </div>
      {person.credits && person.credits.length > 0 ? (
        <div>
          <h3 style={{ marginBottom: 10 }}>Известен по</h3>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
              gap: 12,
            }}
          >
            {person.credits.map((credit) => {
              const posterUrl = credit.poster_path
                ? credit.poster_path.startsWith('http')
                  ? credit.poster_path
                  : `https://image.tmdb.org/t/p/w300${credit.poster_path}`
                : undefined
              const detailPath =
                credit.media_type === 'tv'
                  ? `/series/${credit.id}`
                  : `/movie/${credit.id}`
              return (
                <div
                  key={`${credit.media_type}-${credit.id}`}
                  className='card'
                  style={{ padding: 8, cursor: 'pointer' }}
                  onClick={() => navigate(detailPath)}
                >
                  {posterUrl ? (
                    <img
                      src={posterUrl}
                      alt={credit.title}
                      style={{
                        width: '100%',
                        aspectRatio: '2/3',
                        objectFit: 'cover',
                        borderRadius: 6,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        aspectRatio: '2/3',
                        background: 'rgba(255,255,255,0.04)',
                        borderRadius: 6,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'rgba(255,255,255,0.4)',
                        fontSize: 11,
                      }}
                    >
                      Нет постера
                    </div>
                  )}
                  <div
                    style={{
                      marginTop: 6,
                      fontSize: 13,
                      fontWeight: 500,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {credit.title}
                  </div>
                  <div className='muted' style={{ fontSize: 11 }}>
                    {credit.media_type === 'tv' ? 'Сериал' : 'Фильм'}
                    {credit.year ? ` • ${credit.year}` : ''}
                  </div>
                  {credit.character ? (
                    <div className='muted' style={{ fontSize: 11 }}>
                      {credit.character}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        </div>
      ) : null}
    </div>
  )
}
