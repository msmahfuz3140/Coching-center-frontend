import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'

// Admin-only diagnostic: reports whether variables exist, never their values.
// Previously this was public (force-static), leaking deployment configuration.
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers })
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session?.user || (role !== 'ADMIN' && role !== 'superadmin')) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  return NextResponse.json(
    {
      databaseUrl: process.env.DATABASE_URL ? 'SET' : 'NOT SET',
      betterAuthSecret: process.env.BETTER_AUTH_SECRET ? 'SET' : 'NOT SET',
      cloudinary: process.env.CLOUDINARY_CLOUD_NAME ? 'SET' : 'NOT SET',
      nodeEnv: process.env.NODE_ENV || 'NOT SET',
    },
    { headers: { 'Cache-Control': 'private, no-store' } }
  )
}
