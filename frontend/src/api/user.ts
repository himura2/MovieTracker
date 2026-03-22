import { api } from './client'
import type { RecommendResponse, UserContent, UserStatistics } from './types'
export async function addUserContent(input: {
  content_type: 'movie' | 'series'
  content_id: number
  status: 'planned' | 'watching' | 'watched' | 'dropped'
  rating: number
  review: string
}) {
  const res = await api.post<UserContent>('/user/content', input)
  return res.data
}
export async function listUserContent() {
  const res = await api.get<UserContent[]>('/user/content')
  return res.data
}
export async function updateUserContent(
  id: number,
  input: { status: UserContent['status']; rating: number; review: string },
) {
  const res = await api.put<UserContent>(`/user/content/${id}`, input)
  return res.data
}
export async function deleteUserContent(id: number) {
  const res = await api.delete(`/user/content/${id}`)
  return res.data
}
export async function getStatistics() {
  const res = await api.get<UserStatistics>('/user/statistics')
  return res.data
}
export async function getRecommendations() {
  const res = await api.get<RecommendResponse>('/user/recommendations')
  return res.data
}
