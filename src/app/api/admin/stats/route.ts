import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'

// GET /api/admin/stats - Get real dashboard statistics
export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    const role = (session?.user as { role?: string } | undefined)?.role
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if ((session.user as { isBlocked?: boolean }).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }
    if (role !== 'ADMIN' && role !== 'superadmin') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }
    const [totalUsers, totalCourses, totalEnrollments, approvedEnrollments, pendingEnrollments] = await Promise.all([
      prisma.user.count({ where: { email: { not: 'asif@gmail.com' } } }),
      prisma.course.count(),
      prisma.enrollment.count(),
      prisma.enrollment.count({ where: { status: 'APPROVED' } }),
      prisma.enrollment.count({ where: { status: 'PENDING' } }),
    ])

    // Internal business metrics: keep the short cache browser-side only so a
    // shared CDN cache never stores admin figures.
    return NextResponse.json(
      {
        success: true,
        stats: {
          totalUsers,
          totalCourses,
          totalEnrollments,
          approvedEnrollments,
          pendingEnrollments,
          rejectedEnrollments: totalEnrollments - approvedEnrollments - pendingEnrollments,
        },
      },
      {
        headers: {
          'Cache-Control': 'private, no-store',
        },
      }
    )
  } catch (error) {
    console.error('Error fetching admin stats:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch stats' }, { status: 500 })
  }
}