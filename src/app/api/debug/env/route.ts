import { NextResponse } from 'next/server'

// Build-time diagnostic: rendered once during `next build` and served from the
// CDN, so this route no longer consumes a function invocation per request.
// The response only reports whether variables exist, never their values.
export const dynamic = 'force-static'

export async function GET() {
  return NextResponse.json({
    databaseUrl: process.env.DATABASE_URL ? 'SET' : 'NOT SET',
    jwtSecret: process.env.JWT_SECRET ? 'SET' : 'NOT SET',
    nodeEnv: process.env.NODE_ENV || 'NOT SET',
  })
}
