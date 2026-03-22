import { api } from './client'
import type {
  Movie,
  MovieDetail,
  Series,
  SeriesDetail,
  Person,
  PersonDetail,
  SearchResponse,
} from './types'
export async function searchMovies(
  query: string,
  page = 1,
  type: 'all' | 'movie' | 'tv' = 'all',
  year?: string,
) {
  const params: Record<string, string | number> = {
    q: query,
    page,
  }
  if (type && type !== 'all') {
    params.type = type
  }
  if (year) {
    params.year = year
  }
  const res = await api.get<SearchResponse<Movie>>('/movies/search', {
    params,
  })
  return res.data
}
export async function searchSeries(query: string, page = 1, year?: string) {
  const params: Record<string, string | number> = {
    q: query,
    page,
  }
  if (year) {
    params.year = year
  }
  const res = await api.get<SearchResponse<Series>>('/series/search', {
    params,
  })
  return res.data
}
export async function searchPeople(query: string, page = 1) {
  const params: Record<string, string | number> = {
    q: query,
    page,
  }
  const res = await api.get<SearchResponse<Person>>('/people/search', {
    params,
  })
  return res.data
}
export async function getMovieById(id: number) {
  const res = await api.get<MovieDetail>(`/movies/${id}`)
  return res.data
}
export async function getSeriesById(id: number) {
  const res = await api.get<SeriesDetail>(`/series/${id}`)
  return res.data
}
export async function getPersonById(id: number) {
  const res = await api.get<PersonDetail>(`/people/${id}`)
  return res.data
}
export async function getSeriesDetailsBatch(
  seriesIds: number[],
  throttleMs = 100,
) {
  const details = new Map<number, SeriesDetail>()
  const failures = new Set<number>()
  for (const id of seriesIds) {
    try {
      const detail = await getSeriesById(id)
      details.set(id, detail)
    } catch {
      failures.add(id)
    }
    await new Promise((resolve) => setTimeout(resolve, throttleMs))
  }
  return { details, failures }
}
