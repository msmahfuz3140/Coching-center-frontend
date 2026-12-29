import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { canTransition, isEnrollmentStatus } from '@/lib/enrollmentAccess'

// Admin enrollment management. The Enrollment row in MongoDB is the single
// source of truth for course access: APPROVED grants access and persists
// until an admin explicitly revokes it (REVOKED). Approved rows are never
// hard-deleted through this API.

const NO_STORE = { 'Cache-Control': 'private, no-store' }

async function checkAdmin(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session?.user) return { error: 'Unauthorized', status: 401 as const }
  const role = (session.user as { role?: string }).role
  if (role !== 'ADMIN' && role !== 'superadmin') {
    return { error: 'Forbidden: Admin access required', status: 403 as const }
  }
  return { session }
}

const ENROLLMENT_INCLUDE = {
  user: { select: { id: true, name: true, email: true } },
  course: { select: { id: true, title: true, slug: true, category: true } },
} as const

// GET /api/admin/enrollments?status=&courseId=&page=&limit=
// Returns an array (existing UI contract) plus X-Total-Count for pagination.
export async function GET(request: Request) {
  try {
    const result = await checkAdmin(request)
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const courseId = searchParams.get('courseId')
    if (status && !isEnrollmentStatus(status)) {
      return NextResponse.json({ error: 'Invalid status filter' }, { status: 400 })
    }

    const page = Math.max(1, Number(searchParams.get('page')) || 1)
    const limit = Math.min(500, Math.max(1, Number(searchParams.get('limit')) || 200))

    const where: Record<string, unknown> = {}
    if (status) where.status = status
    if (courseId) where.courseId = courseId

    const [enrollments, total] = await Promise.all([
      prisma.enrollment.findMany({
        where,
        include: ENROLLMENT_INCLUDE,
        orderBy: { enrolledAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.enrollment.count({ where }),
    ])

    return NextResponse.json(enrollments, {
      headers: { ...NO_STORE, 'X-Total-Count': String(total), 'X-Page': String(page), 'X-Limit': String(limit) },
    })
  } catch (error) {
    console.error('Error fetching enrollments:', error)
    return NextResponse.json({ error: 'Failed to fetch enrollments' }, { status: 500 })
  }
}

// PATCH /api/admin/enrollments - Approve / reject / revoke / re-approve.
// Body: { enrollmentId, status: 'APPROVED'|'REJECTED'|'REVOKED', responseMessage? }
export async function PATCH(request: Request) {
  try {
    const result = await checkAdmin(request)
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    const body = await request.json().catch(() => null)
    const enrollmentId = typeof body?.enrollmentId === 'string' ? body.enrollmentId : ''
    const status = body?.status
    const responseMessage =
      typeof body?.responseMessage === 'string' ? body.responseMessage.slice(0, 1000) : undefined

    if (!enrollmentId || !status) {
      return NextResponse.json({ error: 'Enrollment ID and status are required' }, { status: 400 })
    }
    if (!['APPROVED', 'REJECTED', 'REVOKED'].includes(status)) {
      return NextResponse.json({ error: 'Status must be APPROVED, REJECTED or REVOKED' }, { status: 400 })
    }

    const enrollment = await prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      include: ENROLLMENT_INCLUDE,
    })
    if (!enrollment) {
      return NextResponse.json({ error: 'Enrollment not found' }, { status: 404 })
    }
    if (!canTransition(enrollment.status, status)) {
      return NextResponse.json(
        { error: `Cannot change enrollment from ${enrollment.status} to ${status}.` },
        { status: 409 }
      )
    }

    // Atomic guarded update: only succeeds if the status is still what we
    // read, so two admins acting at once cannot overwrite each other.
    const now = new Date()
    const { count } = await prisma.enrollment.updateMany({
      where: { id: enrollmentId, status: enrollment.status },
      data: {
        status,
        responseMessage: responseMessage ?? enrollment.responseMessage ?? null,
        reviewedBy: result.session.user.id,
        reviewedAt: now,
        ...(status === 'APPROVED' && enrollment.status !== 'APPROVED' ? { enrolledAt: now } : {}),
      },
    })
    if (count === 0) {
      return NextResponse.json(
        { error: 'Enrollment was just changed by someone else. Refresh and try again.' },
        { status: 409 }
      )
    }

    const updated = await prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      include: ENROLLMENT_INCLUDE,
    })

    if (enrollment.status !== status) {
      const copy = {
        APPROVED: {
          type: 'enrollment_approved',
          title: 'Enrollment Approved!',
          message: `You have been approved for "${enrollment.course.title}". Start learning now!`,
        },
        REJECTED: {
          type: 'enrollment_rejected',
          title: 'Enrollment Rejected',
          message: `Your enrollment request for "${enrollment.course.title}" was not approved.${responseMessage ? ` Reason: ${responseMessage}` : ''}`,
        },
        REVOKED: {
          type: 'enrollment_revoked',
          title: 'Course Access Revoked',
          message: `Your access to "${enrollment.course.title}" was revoked by the admin.${responseMessage ? ` Reason: ${responseMessage}` : ''}`,
        },
      }[status as 'APPROVED' | 'REJECTED' | 'REVOKED']
      try {
        await prisma.notification.create({
          data: { ...copy, userId: enrollment.user.id, courseId: enrollment.course.id },
        })
      } catch (notifErr) {
        console.error('Enrollment notification error:', notifErr)
      }
    }

    return NextResponse.json(
      { message: `Enrollment ${status.toLowerCase()} successfully`, enrollment: updated },
      { headers: NO_STORE }
    )
  } catch (error) {
    console.error('Error updating enrollment:', error)
    return NextResponse.json({ error: 'Failed to update enrollment' }, { status: 500 })
  }
}

// DELETE /api/admin/enrollments?id=
// An APPROVED enrollment is revoked (row kept for history/progress and can be
// re-approved) instead of being destroyed. Only non-approved records are
// actually deleted.
export async function DELETE(request: Request) {
  try {
    const result = await checkAdmin(request)
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    const id = new URL(request.url).searchParams.get('id')
    if (!id) {
      return NextResponse.json({ error: 'Enrollment ID is required' }, { status: 400 })
    }

    const enrollment = await prisma.enrollment.findUnique({ where: { id } })
    if (!enrollment) {
      return NextResponse.json({ error: 'Enrollment not found' }, { status: 404 })
    }

    if (enrollment.status === 'APPROVED') {
      const updated = await prisma.enrollment.update({
        where: { id },
        data: {
          status: 'REVOKED',
          reviewedBy: result.session.user.id,
          reviewedAt: new Date(),
          responseMessage: 'Access revoked by admin.',
        },
        include: ENROLLMENT_INCLUDE,
      })
      return NextResponse.json(
        { message: 'Enrollment access revoked', enrollment: updated, revoked: true },
        { headers: NO_STORE }
      )
    }

    await prisma.enrollment.delete({ where: { id } })
    return NextResponse.json({ message: 'Enrollment deleted successfully', revoked: false }, { headers: NO_STORE })
  } catch (error) {
    console.error('Error deleting enrollment:', error)
    return NextResponse.json({ error: 'Failed to delete enrollment' }, { status: 500 })
  }
}
