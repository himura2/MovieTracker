import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import { listUserContent } from '../api/user'
import type { UserContent } from '../api/types'
type LibraryState = {
  libraryKeys: Set<string>
  loading: boolean
  refresh: () => Promise<void>
}
const LibraryContext = createContext<LibraryState | undefined>(undefined)
function makeKey(contentType: string, contentId: number) {
  return `${contentType}:${contentId}`
}
export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [libraryKeys, setLibraryKeys] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(false)
  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const items: UserContent[] = await listUserContent()
      const keys = new Set(
        items.map((it) => makeKey(it.content_type, it.content_id)),
      )
      setLibraryKeys(keys)
    } catch {
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    void refresh()
  }, [refresh])
  return (
    <LibraryContext.Provider value={{ libraryKeys, loading, refresh }}>
      {children}
    </LibraryContext.Provider>
  )
}
export function useLibrary() {
  const ctx = useContext(LibraryContext)
  if (!ctx) throw new Error('useLibrary must be used within LibraryProvider')
  return ctx
}
export function isInLibrary(
  libraryKeys: Set<string>,
  contentType: 'movie' | 'series',
  contentId: number,
) {
  return libraryKeys.has(makeKey(contentType, contentId))
}
