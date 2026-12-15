/**
 * Small client-side cache for the student's enrollment list.
 *
 * Four dashboard screens (home, courses, assignments, profile) each load
 * `/api/enrollments` on mount. Navigating between them used to re-run the same
 * authenticated query every time. This helper de-duplicates concurrent calls
 * and reuses the result for a short window.
 *
 * The response stays private to one browser; mutations call
 * `invalidateEnrollments()` so the next screen always sees fresh data.
 */

const TTL_MS = 15_000

let cached: { at: number; promise: Promise<unknown[]> } | null = null

async function requestEnrollments(): Promise<unknown[]> {
  const res = await fetch('/api/enrollments', {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) return []
    throw new Error('Failed to load enrollments')
  }
  const data = await res.json()
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.enrollments)) return data.enrollments
  return []
}

export function fetchEnrollments(options: { force?: boolean } = {}): Promise<unknown[]> {
  const now = Date.now()
  if (!options.force && cached && now - cached.at < TTL_MS) {
    return cached.promise
  }

  const promise = requestEnrollments().catch((error) => {
    cached = null
    throw error
  })

  cached = { at: now, promise }
  return promise
}

export function invalidateEnrollments() {
  cached = null
}
