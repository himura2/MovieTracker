import type { Person } from '../api/types'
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
export function PersonCard({ person }: { person: Person }) {
  const name = person.name ?? 'Нет имени'
  const department = translateDepartment(person.known_for_department ?? '')
  const profileUrl = person.profile_path
    ? person.profile_path.startsWith('http')
      ? person.profile_path
      : `https://image.tmdb.org/t/p/w300${person.profile_path}`
    : undefined
  const knownForTitles =
    person.known_for
      ?.map((w) => w.title || w.name)
      .filter(Boolean)
      .slice(0, 3)
      .join(', ') ?? ''
  return (
    <div
      className='card'
      style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}
    >
      {profileUrl ? (
        <img
          src={profileUrl}
          alt={name}
          style={{
            width: 80,
            height: 120,
            objectFit: 'cover',
            borderRadius: 6,
            flexShrink: 0,
          }}
        />
      ) : (
        <div
          style={{
            width: 80,
            height: 120,
            backgroundColor: 'rgba(255,255,255,0.06)',
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(255,255,255,0.4)',
            fontSize: 11,
            flexShrink: 0,
          }}
        >
          Нет фото
        </div>
      )}
      <div>
        <h3 style={{ margin: 0 }}>{name}</h3>
        {department ? (
          <div className='muted' style={{ fontSize: 13, marginTop: 4 }}>
            {department}
          </div>
        ) : null}
        {knownForTitles ? (
          <div className='muted' style={{ fontSize: 12, marginTop: 6 }}>
            Известен по: {knownForTitles}
          </div>
        ) : null}
      </div>
    </div>
  )
}
