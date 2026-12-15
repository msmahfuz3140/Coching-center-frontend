import { authClient } from '@/lib/auth-client'

/**
 * De-duplicates concurrent session lookups on the client.
 *
 * Several layout/page components mount together (navbar + page, top bar +
 * sidebar + dashboard). Without this, each one fired its own
 * `/api/auth/get-session` request. The in-flight promise is shared, so a burst
 * of mounts results in a single request.
 *
 * A signed-in session is also reused for a few seconds, because the navbar
 * reloads the session on every route change. Only positive results are cached:
 * a cached "no session" could keep the navbar signed out right after login.
 * Sign-in and sign-out call `invalidateSessionCache()` so the UI is never
 * stale after an auth change.
 */
type SessionResponse = Awaited<ReturnType<typeof authClient.getSession>>

const CACHE_TTL_MS = 15_000

let inFlight: Promise<SessionResponse> | null = null
let cached: { at: number; result: SessionResponse } | null = null

export function getSessionShared(options: { force?: boolean } = {}): Promise<SessionResponse> {
  if (!options.force && cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return Promise.resolve(cached.result)
  }

  if (!inFlight) {
    inFlight = authClient
      .getSession()
      .then((result) => {
        cached = (result as { data?: { user?: unknown } })?.data?.user
          ? { at: Date.now(), result }
          : null
        return result
      })
      .finally(() => {
        inFlight = null
      })
  }

  return inFlight
}

/** Call after sign-in, sign-out or a role/profile change. */
export function invalidateSessionCache() {
  cached = null
}
