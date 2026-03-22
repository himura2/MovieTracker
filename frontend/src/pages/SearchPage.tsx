import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { searchMovies, searchSeries, searchPeople } from '../api/content'
import { addUserContent } from '../api/user'
import type { Movie, Series, Person } from '../api/types'
import { SearchBar } from '../components/SearchBar'
import { MovieCard } from '../components/MovieCard'
import { SeriesCard } from '../components/SeriesCard'
import { PersonCard } from '../components/PersonCard'
import { Spinner } from '../components/Spinner'
import { useLibrary, isInLibrary } from '../state/LibraryContext'
type SearchType = 'movies' | 'tv' | 'people'
export function SearchPage() {
  const navigate = useNavigate()
  const { type } = useParams<{ type: SearchType }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const searchType = (
    type === 'movies' || type === 'tv' || type === 'people' ? type : 'movies'
  ) as SearchType
  const initialQuery = searchParams.get('q') ?? ''
  const initialRating = Number(searchParams.get('rating') ?? '0')
  const initialYear = searchParams.get('year') ?? ''
  const initialPage = Number(searchParams.get('page') ?? '1')
  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState<Movie[] | Series[] | Person[]>([])
  const [page, setPage] = useState(initialPage)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(!!initialQuery)
  const [minRating, setMinRating] = useState(initialRating)
  const [yearFilter, setYearFilter] = useState(initialYear)
  const [genreFilter, setGenreFilter] = useState('')
  const availableGenres = useMemo(() => {
    if (searchType === 'people' || !Array.isArray(results)) return []
    const genreSet = new Set<string>()
    for (const item of results) {
      const media = item as Movie | Series
      if (media.genre) {
        for (const g of media.genre.split(',')) {
          const trimmed = g.trim()
          if (trimmed) genreSet.add(trimmed)
        }
      }
    }
    return Array.from(genreSet).sort()
  }, [results, searchType])
  const filteredResults = useMemo(() => {
    if (!Array.isArray(results)) return []
    if (searchType === 'people') {
      return results
    }
    const year = Number(yearFilter)
    return results.filter((item) => {
      if (!item) return false
      if (searchType === 'movies' || searchType === 'tv') {
        const media = item as Movie | Series
        if (minRating > 0 && (media.rating ?? 0) < minRating) return false
        if (yearFilter && !Number.isNaN(year) && media.year !== year)
          return false
        if (genreFilter && !(media.genre ?? '').includes(genreFilter))
          return false
      }
      return true
    })
  }, [results, minRating, yearFilter, genreFilter, searchType])
  const runSearch = async (q: string, nextPage = 1, yearParam?: string) => {
    setHasSearched(true)
    setError(null)
    setLoading(true)
    try {
      let res: any
      if (searchType === 'movies') {
        res = await searchMovies(q, nextPage, 'movie', yearParam)
      } else if (searchType === 'tv') {
        res = await searchSeries(q, nextPage, yearParam)
      } else if (searchType === 'people') {
        res = await searchPeople(q, nextPage)
      }
      if (!res) {
        setResults([])
        setTotalPages(1)
        return
      }
      setPage(res.page ?? 1)
      setTotalPages(res.total_pages ?? 1)
      setResults(res.results ?? [])
    } catch (err: any) {
      setResults([])
      setError(err?.response?.data?.error ?? 'Ошибка при поиске')
    } finally {
      setLoading(false)
    }
  }
  const initialLoad = useRef(false)
  useEffect(() => {
    if (initialLoad.current) return
    initialLoad.current = true
    if (initialQuery) {
      runSearch(initialQuery, initialPage, initialYear || undefined)
    }
  }, [])
  useEffect(() => {
    initialLoad.current = false
    setQuery('')
    setResults([])
    setPage(1)
    setError(null)
    setHasSearched(false)
    setGenreFilter('')
  }, [searchType])
  const getPageButtons = (current: number, total: number) => {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1)
    }
    const pages: Array<number | '...'> = [1]
    const left = Math.max(2, current - 1)
    const right = Math.min(total - 1, current + 1)
    if (left > 2) pages.push('...')
    for (let p = left; p <= right; p += 1) {
      pages.push(p)
    }
    if (right < total - 1) pages.push('...')
    pages.push(total)
    return pages
  }
  useEffect(() => {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (minRating) params.set('rating', String(minRating))
    if (yearFilter) params.set('year', yearFilter)
    if (query) params.set('page', String(page))
    setSearchParams(params)
  }, [query, minRating, yearFilter, page, setSearchParams])
  const getSearchTypeLabel = () => {
    switch (searchType) {
      case 'movies':
        return 'Поиск фильмов'
      case 'tv':
        return 'Поиск сериалов'
      case 'people':
        return 'Поиск людей'
      default:
        return 'Поиск'
    }
  }
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div className='card'>
        <h2 style={{ marginTop: 0 }}>{getSearchTypeLabel()}</h2>
        <SearchBar
          value={query}
          onChange={setQuery}
          onSearch={async (q) => {
            if (!q) return
            setPage(1)
            setResults([])
            await runSearch(q, 1, yearFilter || undefined)
          }}
          onClear={() => {
            setQuery('')
            setResults([])
            setPage(1)
            setError(null)
            setHasSearched(false)
          }}
        />
        {/* Filters (only for movies and TV) */}
        {searchType !== 'people' ? (
          <div
            style={{
              display: 'flex',
              gap: 12,
              flexWrap: 'wrap',
              marginTop: 10,
            }}
          >
            <div>
              <label className='muted' style={{ fontSize: 12 }}>
                Мин. рейтинг
              </label>
              <input
                type='number'
                min={0}
                max={10}
                step={0.1}
                value={minRating}
                onChange={(e) => {
                  const nextRating = Number(e.target.value)
                  setMinRating(nextRating)
                  setPage(1)
                  if (hasSearched && query) {
                    setResults([])
                    runSearch(query, 1, yearFilter || undefined)
                  }
                }}
                style={{ width: 80 }}
              />
            </div>
            <div>
              <label className='muted' style={{ fontSize: 12 }}>
                Год
              </label>
              <input
                type='number'
                placeholder='Все'
                value={yearFilter}
                onChange={(e) => {
                  const nextYear = e.target.value
                  setYearFilter(nextYear)
                  setPage(1)
                  if (hasSearched && query) {
                    setResults([])
                    runSearch(query, 1, nextYear || undefined)
                  }
                }}
                style={{ width: 100 }}
              />
            </div>
            {availableGenres.length > 0 ? (
              <div>
                <label className='muted' style={{ fontSize: 12 }}>
                  Жанр
                </label>
                <select
                  value={genreFilter}
                  onChange={(e) => setGenreFilter(e.target.value)}
                  style={{ minWidth: 120 }}
                >
                  <option value=''>Все</option>
                  {availableGenres.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>
        ) : null}
        {error ? (
          <div className='error' style={{ marginTop: 10 }}>
            {error}
          </div>
        ) : null}
      </div>
      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Spinner />
          <span className='muted'>Загрузка...</span>
        </div>
      ) : null}
      {hasSearched && !loading && results.length === 0 ? (
        <div className='muted'>По вашему запросу ничего не найдено.</div>
      ) : hasSearched &&
        !loading &&
        results.length > 0 &&
        filteredResults.length === 0 ? (
        <div className='muted'>
          Нет результатов, подходящих под выбранные фильтры.
        </div>
      ) : null}
      {filteredResults.length > 0 ? (
        <>
          <div className='grid'>
            {filteredResults.map((item, idx) => {
              if (searchType === 'people') {
                const person = item as Person
                return (
                  <div
                    key={`person-${person.id}-${idx}`}
                    onClick={() => navigate(`/person/${person.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <PersonCard person={person} />
                  </div>
                )
              } else if (searchType === 'movies') {
                const movie = item as Movie
                return (
                  <div
                    key={`${movie.type}-${movie.id}`}
                    onClick={() => navigate(`/movie/${movie.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <MovieCard
                      movie={movie}
                      action={
                        <AddToLibraryButton
                          contentId={movie.id}
                          contentType='movie'
                          onAdded={() => {}}
                        />
                      }
                    />
                  </div>
                )
              } else {
                const series = item as Series
                return (
                  <div
                    key={`tv-${series.id}`}
                    onClick={() => navigate(`/series/${series.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <SeriesCard
                      series={series}
                      action={
                        <AddToLibraryButton
                          contentId={series.id}
                          contentType='series'
                          onAdded={() => {}}
                        />
                      }
                    />
                  </div>
                )
              }
            })}
          </div>
          {/* Pagination */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              marginTop: 14,
              flexWrap: 'wrap',
            }}
          >
            <button
              className='btn'
              disabled={loading || page <= 1}
              onClick={() =>
                runSearch(query, Math.max(1, page - 1), yearFilter || undefined)
              }
            >
              ‹ Предыдущая
            </button>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              {getPageButtons(page, totalPages).map((p) =>
                p === '...' ? (
                  <span key={String(p)} className='muted'>
                    ...
                  </span>
                ) : (
                  <button
                    key={p}
                    className='btn'
                    disabled={loading || p === page}
                    style={
                      p === page
                        ? { opacity: 0.7, cursor: 'default' }
                        : undefined
                    }
                    onClick={() =>
                      runSearch(query, p as number, yearFilter || undefined)
                    }
                  >
                    {p}
                  </button>
                ),
              )}
            </div>
            <button
              className='btn'
              disabled={loading || page >= totalPages}
              onClick={() =>
                runSearch(
                  query,
                  Math.min(totalPages, page + 1),
                  yearFilter || undefined,
                )
              }
            >
              Следующая ›
            </button>
          </div>
        </>
      ) : null}
    </div>
  )
}
function AddToLibraryButton({
  contentId,
  contentType,
  onAdded,
}: {
  contentId: number
  contentType: 'movie' | 'series'
  onAdded: () => void
}) {
  const { libraryKeys, refresh } = useLibrary()
  const alreadyAdded = isInLibrary(libraryKeys, contentType, contentId)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  if (alreadyAdded) {
    return (
      <div style={{ minWidth: 160 }}>
        <button className='btn' disabled style={{ opacity: 0.7 }}>
          Уже в библиотеке
        </button>
      </div>
    )
  }
  return (
    <div style={{ minWidth: 160 }}>
      <button
        className='btn primary'
        disabled={saving}
        onClick={async (e) => {
          e.stopPropagation()
          setErr(null)
          setSaving(true)
          try {
            await addUserContent({
              content_type: contentType,
              content_id: contentId,
              status: 'planned',
              rating: 0,
              review: '',
            })
            await refresh()
            onAdded()
          } catch (e: any) {
            setErr(e?.response?.data?.error ?? 'Не удалось добавить')
          } finally {
            setSaving(false)
          }
        }}
      >
        {saving ? 'Добавление...' : 'Добавить'}
      </button>
      {err ? (
        <div className='error' style={{ marginTop: 6, fontSize: 12 }}>
          {err}
        </div>
      ) : null}
    </div>
  )
}
