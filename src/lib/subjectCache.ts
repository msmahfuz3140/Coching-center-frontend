// Lightweight client-side cache for subject video pages.
// - Avoids re-fetching the same folder/pagination page during a session.
// - De-duplicates concurrent requests (e.g. double clicks).
// - Entries expire quickly and can be invalidated after admin mutations.

export interface SubjectVideo {
  id: string
  title: string
  description: string | null
  youtubeUrl: string
  duration: number | null
  orderIndex: number
  isFree: boolean
  subjectId: string | null
}

export interface SubjectVideoPage {
  subject: { id: string; name: string } | null
  videos: SubjectVideo[]
  total: number
  page: number
  limit: number
  hasMore: boolean
  hasAccess: boolean
}

interface CacheParams {
  courseSlug: string
  subjectId: string
  page: number
  limit: number
  /**
   * Identifies whose access the payload was sanitized for (user id, or
   * 'anon'). Without this, a locked page cached before approval — or by a
   * different student on a shared device — could be served after approval,
   * and unlocked URLs could linger after revocation/logout.
   */
  userScope?: string
}

const CACHE_TTL_MS = 30_000
const MAX_CACHE_ENTRIES = 80

const cache = new Map<string, { expiresAt: number; data: SubjectVideoPage }>()
const inFlight = new Map<string, Promise<SubjectVideoPage>>()

function cacheKey(params: CacheParams) {
  return `${params.userScope ?? 'anon'}|${params.courseSlug}|${params.subjectId}|${params.page}|${params.limit}`
}

function pruneCache() {
  const now = Date.now()
  for (const [key, entry] of cache) {
    if (entry.expiresAt <= now) cache.delete(key)
  }
  while (cache.size > MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value
    if (oldest === undefined) break
    cache.delete(oldest)
  }
}

export function peekSubjectVideos(params: CacheParams): SubjectVideoPage | null {
  const key = cacheKey(params)
  const entry = cache.get(key)
  if (!entry) return null
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key)
    return null
  }
  return entry.data
}

export async function fetchSubjectVideos(
  params: CacheParams,
  options: { force?: boolean } = {}
): Promise<SubjectVideoPage> {
  if (!options.force) {
    const cached = peekSubjectVideos(params)
    if (cached) return cached
  }

  const key = cacheKey(params)
  const pending = inFlight.get(key)
  if (pending) return pending

  const request = (async () => {
    const query = new URLSearchParams({
      subjectId: params.subjectId,
      page: String(params.page),
      limit: String(params.limit),
    })

    const res = await fetch(`/api/courses/${encodeURIComponent(params.courseSlug)}/videos?${query.toString()}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })

    if (!res.ok) {
      const body = await res.json().catch(() => ({} as { error?: string }))
      throw new Error(body.error || 'Failed to load videos')
    }

    const data = (await res.json()) as SubjectVideoPage
    cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data })
    pruneCache()
    return data
  })()

  inFlight.set(key, request)
  try {
    return await request
  } finally {
    inFlight.delete(key)
  }
}

// Call after any admin create/edit/delete that can change folder contents.
export function invalidateSubjectVideoCache() {
  cache.clear()
  inFlight.clear()
}
