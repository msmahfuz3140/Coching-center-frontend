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

export class EnrollmentAuthError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'EnrollmentAuthError'
    this.status = status
  }
}

async function requestEnrollments(): Promise<unknown[]> {
  const res = await fetch('/api/enrollments', {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  })
  if (!res.ok) {
    // An expired session or blocked account must NOT look like "no
    // enrollments" — that made approved students see locks/empty dashboards
    // while the admin still saw them as approved.
    if (res.status === 401) {
      throw new EnrollmentAuthError(401, 'Your session has expired. Please log in again.')
    }
    if (res.status === 403) {
      throw new EnrollmentAuthError(403, 'Your account has been blocked. Contact the coaching center.')
    }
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

// When the student returns to the tab (e.g. after an admin approved them in
// another browser), drop the short-lived cache so the next screen re-checks
// the database instead of showing a stale lock.
if (typeof window !== 'undefined') {
  window.addEventListener('focus', () => {
    cached = null
  })
}
