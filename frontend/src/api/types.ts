export type Movie = {
  id: number
  title: string
  original_title?: string
  year: number
  description: string
  genre?: string
  type?: 'movie' | 'tv'
  poster_path?: string
  rating?: number
}
export type Series = {
  id: number
  title: string
  name?: string
  original_title?: string
  original_name?: string
  year: number
  first_air_date?: string
  description: string
  genre?: string
  type: 'tv'
  poster_path?: string
  rating?: number
  number_of_seasons?: number
  number_of_episodes?: number
}
export type SeriesDetail = Series & {
  vote_count?: number
  seasons?: Array<{
    season_number: number
    name: string
    episode_count: number
  }>
  genres?: string[]
  cast?: string[]
  director?: string
  writers?: string[]
}
export type Person = {
  id: number
  name: string
  known_for_department: string
  profile_path?: string
  popularity?: number
  known_for?: Array<{
    id: number
    title?: string
    name?: string
    poster_path?: string
    media_type: 'movie' | 'tv'
  }>
}
export type PersonDetail = {
  id: number
  name: string
  known_for_department: string
  profile_path?: string
  birthday?: string
  deathday?: string
  place_of_birth?: string
  biography?: string
  popularity?: number
  credits?: PersonCredit[]
}
export type PersonCredit = {
  id: number
  media_type: 'movie' | 'tv'
  title: string
  poster_path?: string
  year?: number
  rating?: number
  character?: string
}
export type MovieDetail = Movie & {
  vote_count?: number
  runtime?: number
  genres?: string[]
  cast?: string[]
  director?: string
  writers?: string[]
}
export type SearchResponse<T = Movie> = {
  results: T[]
  page: number
  total_pages: number
  total_results: number
}
export type UserContent = {
  id: number
  user_id: number
  content_type: 'movie' | 'series'
  content_id: number
  status: 'planned' | 'watching' | 'watched' | 'dropped'
  rating: number
  review: string
  created_at: string
  updated_at: string
  title?: string
  poster_path?: string
  year?: number
  genre?: string
}
export type GenreCount = { genre: string; count: number }
export type RatingByMonth = { month: string; average_score: number }
export type RatingBucket = { rating: number; count: number }
export type MonthActivity = { month: string; count: number }
export type RecItem = {
  id: number
  title: string
  poster_path: string
  year: number
  rating: number
  media_type: string
}
export type RecSection = {
  title: string
  items: RecItem[]
}
export type RecommendResponse = {
  sections: RecSection[]
}
export type FavoritePerson = {
  id: number
  name: string
  profile_path: string
  count: number
}
export type UserStatistics = {
  total_watched: number
  total_planned: number
  total_items: number
  average_rating: number
  by_genre: GenreCount[]
  by_month: RatingByMonth[]
  rating_histogram: RatingBucket[]
  monthly_timeline: MonthActivity[]
  top_actors: FavoritePerson[]
  top_directors: FavoritePerson[]
}
