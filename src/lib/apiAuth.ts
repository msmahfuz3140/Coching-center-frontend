import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'

/**
 * Shared server-side admin guard for /api/admin/** handlers.
 * Checks session, ADMIN/superadmin role AND blocked status — previously
 * several admin GETs only checked that *someone* was logged in, letting any
 * student fetch all paid video URLs.
 */
export async function requireAdmin(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session?.user) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  const user = session.user as { role?: string; isBlocked?: boolean }
  if (user.isBlocked) {
    return { error: NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 }) }
  }
  if (user.role !== 'ADMIN' && user.role !== 'superadmin') {
    return { error: NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 }) }
  }
  return { session }
}
