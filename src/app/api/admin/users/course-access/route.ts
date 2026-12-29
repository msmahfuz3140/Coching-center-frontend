import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { diffCourseAccess, normalizeIdList } from '@/lib/enrollmentAccess'

// Course access is represented via Enrollment status.
// Enrollment.status === 'APPROVED' => the student has access. The database
// row is the single source of truth; approval persists until an admin
// explicitly revokes it (status REVOKED). Rows are never hard-deleted here,
// so progress/history survive and a revoke can be undone by re-approving.

const NO_STORE = { 'Cache-Control': 'private, no-store' }

async function requireAdmin(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session?.user) return { error: 'Unauthorized', status: 401 as const }
  const role = (session.user as { role?: string }).role
  if (role !== 'ADMIN' && role !== 'superadmin') {
    return { error: 'Forbidden', status: 403 as const }
  }
  return { session }
}

export async function GET(request: Request) {
  try {
    const result = await requireAdmin(request)
    if ('error' in result) {
      return NextResponse.json({ success: false, message: result.error }, { status: result.status })
    }

    const userId = new URL(request.url).searchParams.get('userId')
    if (!userId) {
      return NextResponse.json({ success: false, message: 'userId is required' }, { status: 400 })
    }

    const [user, courses, approvedEnrollments] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true } }),
      prisma.course.findMany({
        orderBy: { createdAt: 'desc' },
        select: { id: true, title: true, slug: true, category: true, isPublished: true },
      }),
      prisma.enrollment.findMany({
        where: { userId, status: 'APPROVED' },
        select: { courseId: true },
      }),
    ])

    if (!user) {
      return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 })
    }

    return NextResponse.json(
      {
        success: true,
        user,
        courses,
        approvedCourseIds: approvedEnrollments.map((e: { courseId: string }) => e.courseId),
      },
      { headers: NO_STORE }
    )
  } catch (error) {
    console.error('Get course access error', error)
    return NextResponse.json({ success: false, message: 'Failed to load course access.' }, { status: 500 })
  }
}

/**
 * PATCH body: { userId, courseIds, expectedApprovedCourseIds }
 *
 * `expectedApprovedCourseIds` is the snapshot the admin loaded in the modal.
 * If the database no longer matches it (another admin changed access, or the
 * modal failed to load and would have submitted an empty list), the request
 * is rejected with 409 and NOTHING is changed. This replaces the old
 * full-replace sync that silently deleted every approval not present in the
 * submitted checkbox list.
 */
export async function PATCH(request: Request) {
  try {
    const result = await requireAdmin(request)
    if ('error' in result) {
      return NextResponse.json({ success: false, message: result.error }, { status: result.status })
    }
    const adminId = result.session.user.id

    const body = await request.json().catch(() => null)
    const userId = typeof body?.userId === 'string' ? body.userId : ''
    const courseIds = normalizeIdList(body?.courseIds)
    const expected = normalizeIdList(body?.expectedApprovedCourseIds)

    if (!userId) {
      return NextResponse.json({ success: false, message: 'userId is required.' }, { status: 400 })
    }
    if (courseIds === null) {
      return NextResponse.json({ success: false, message: 'courseIds must be an array of course ids.' }, { status: 400 })
    }
    if (expected === null) {
      return NextResponse.json(
        {
          success: false,
          message: 'expectedApprovedCourseIds is required. Reload the course access list and try again.',
        },
        { status: 400 }
      )
    }

    const [user, validCourses] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { id: true } }),
      courseIds.length
        ? prisma.course.findMany({ where: { id: { in: courseIds } }, select: { id: true, title: true } })
        : Promise.resolve([] as { id: string; title: string }[]),
    ])
    if (!user) {
      return NextResponse.json({ success: false, message: 'User not found.' }, { status: 404 })
    }
    if (validCourses.length !== courseIds.length) {
      return NextResponse.json({ success: false, message: 'One or more selected courses do not exist.' }, { status: 400 })
    }
    const courseTitle = new Map(validCourses.map((c) => [c.id, c.title]))

    const outcome = await prisma.$transaction(async (tx: any) => {
      const existingApproved = await tx.enrollment.findMany({
        where: { userId, status: 'APPROVED' },
        select: { courseId: true },
      })
      const existingIds = existingApproved.map((e: { courseId: string }) => e.courseId)
      const diff = diffCourseAccess(existingIds, courseIds, expected)
      if (diff.stale) return { stale: true as const, approvedCourseIds: existingIds }

      const now = new Date()
      // Revoke: keep the row (progress/history), only change status.
      for (const courseId of diff.revoke) {
        await tx.enrollment.update({
          where: { userId_courseId: { userId, courseId } },
          data: {
            status: 'REVOKED',
            reviewedBy: adminId,
            reviewedAt: now,
            responseMessage: 'Access revoked by admin.',
          },
        })
      }
      // Grant: upsert APPROVED without resetting progress.
      for (const courseId of diff.grant) {
        await tx.enrollment.upsert({
          where: { userId_courseId: { userId, courseId } },
          create: {
            userId,
            courseId,
            status: 'APPROVED',
            reviewedBy: adminId,
            reviewedAt: now,
          },
          update: {
            status: 'APPROVED',
            reviewedBy: adminId,
            reviewedAt: now,
            responseMessage: null,
          },
        })
      }

      // Notify the student about each change (best-effort, same transaction).
      const notifications = [
        ...diff.grant.map((courseId) => ({
          type: 'enrollment_approved',
          title: 'Enrollment Approved!',
          message: `You have been approved for "${courseTitle.get(courseId) ?? 'a course'}". Start learning now!`,
          userId,
          courseId,
        })),
        ...diff.revoke.map((courseId) => ({
          type: 'enrollment_revoked',
          title: 'Course Access Revoked',
          message: 'Your access to a course was revoked by the admin. Contact the coaching center if this is a mistake.',
          userId,
          courseId,
        })),
      ]
      if (notifications.length) {
        await tx.notification.createMany({ data: notifications })
      }

      return { stale: false as const, granted: diff.grant, revoked: diff.revoke, approvedCourseIds: courseIds }
    })

    if (outcome.stale) {
      return NextResponse.json(
        {
          success: false,
          code: 'STALE_SNAPSHOT',
          message:
            'Course access changed since you opened this list (another admin may have updated it). Nothing was changed — the list has been refreshed, please review and save again.',
          approvedCourseIds: outcome.approvedCourseIds,
        },
        { status: 409, headers: NO_STORE }
      )
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Course access updated.',
        granted: outcome.granted,
        revoked: outcome.revoked,
        approvedCourseIds: outcome.approvedCourseIds,
      },
      { headers: NO_STORE }
    )
  } catch (error) {
    console.error('Update course access error', error)
    return NextResponse.json({ success: false, message: 'Failed to update course access.' }, { status: 500 })
  }
}
