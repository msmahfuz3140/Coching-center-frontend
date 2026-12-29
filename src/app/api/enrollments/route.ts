import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { isEnrollmentStatus } from '@/lib/enrollmentAccess'
import { checkRateLimit, clientIp, rateLimitResponse } from '@/lib/rateLimit'

// POST /api/enrollments - Request enrollment in a course
export async function POST(request: Request) {
  try {
    // Try to get session from cookie
    let session = await auth.api.getSession({ 
      headers: request.headers 
    })
    
    // If no session from cookie, try Bearer token
    if (!session?.user) {
      const authHeader = request.headers.get('Authorization')
      if (authHeader?.startsWith('Bearer ')) {
        const token = authHeader.slice(7)
        session = await auth.api.getSession({ 
          headers: new Headers({
            cookie: `better-auth.session_token=${token}`
          })
        })
      }
    }
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized - Please login first' }, { status: 401 })
    }

    const limit = checkRateLimit(`enroll:${session.user.id}:${clientIp(request)}`, 20, 60_000)
    if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds)

    if ((session.user as any).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }

    const body = await request.json().catch(() => null)
    const courseId = typeof body?.courseId === 'string' ? body.courseId : ''
    const requestMessage =
      typeof body?.requestMessage === 'string' ? body.requestMessage.slice(0, 1000) : undefined

    if (!courseId) {
      return NextResponse.json({ error: 'Course ID is required' }, { status: 400 })
    }

    // Check if course exists and is published
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, isPublished: true, title: true }
    })

    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }

    if (!course.isPublished) {
      return NextResponse.json({ error: 'This course is not available for enrollment' }, { status: 400 })
    }

    // Check if already has an enrollment (any status)
    const existingEnrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId: session.user.id,
          courseId: courseId
        }
      }
    })

    if (existingEnrollment) {
      if (existingEnrollment.status === 'APPROVED') {
        return NextResponse.json({ error: 'You are already enrolled in this course' }, { status: 400 })
      }
      if (existingEnrollment.status === 'PENDING') {
        return NextResponse.json({ error: 'You already have a pending enrollment request for this course' }, { status: 400 })
      }
      if (existingEnrollment.status === 'REJECTED' || existingEnrollment.status === 'REVOKED') {
        // Allow re-requesting after rejection/revocation. Guarded update so a
        // concurrent admin approval can never be overwritten back to PENDING.
        const { count } = await prisma.enrollment.updateMany({
          where: { id: existingEnrollment.id, status: existingEnrollment.status },
          data: {
            status: 'PENDING',
            requestMessage: requestMessage || 'Re-requesting enrollment',
            responseMessage: null,
            reviewedBy: null,
            reviewedAt: null
          },
        })
        if (count === 0) {
          return NextResponse.json(
            { error: 'Your enrollment was just updated by an admin. Refresh to see the latest status.' },
            { status: 409 }
          )
        }
        const updated = await prisma.enrollment.findUnique({
          where: { id: existingEnrollment.id },
          include: { course: { select: { id: true, title: true, slug: true } } },
        })
        return NextResponse.json(updated, { status: 200, headers: { 'Cache-Control': 'private, no-store' } })
      }
    }

    // Create enrollment request (unique [userId, courseId] prevents duplicates;
    // a concurrent double-submit surfaces as P2002 and is handled below)
    let enrollment
    try {
      enrollment = await prisma.enrollment.create({
      data: {
        userId: session.user.id,
        courseId: courseId,
        status: 'PENDING',
        requestMessage: requestMessage || 'Requesting enrollment access',
        progress: 0
      },
        include: {
          course: {
            select: {
              id: true,
              title: true,
              slug: true
            }
          }
        }
      })
    } catch (createError: any) {
      if (createError?.code === 'P2002') {
        return NextResponse.json(
          { error: 'You already have an enrollment request for this course' },
          { status: 409 }
        )
      }
      throw createError
    }

    return NextResponse.json({
      message: 'Enrollment request submitted successfully. Waiting for admin approval.',
      enrollment
    }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('Error requesting enrollment:', error)
    return NextResponse.json({ error: 'Failed to request enrollment' }, { status: 500 })
  }
}

// GET /api/enrollments - Get user's enrollments
export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ 
      headers: request.headers 
    })
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if ((session.user as any).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')

    if (status && !isEnrollmentStatus(status)) {
      return NextResponse.json({ error: 'Invalid status filter' }, { status: 400 })
    }
    const where: any = { userId: session.user.id }
    if (status) {
      where.status = status
    }

    // Only project the course fields the dashboards actually render. The full
    // `videos` relation used to be returned even though no dashboard page reads
    // it, which made this endpoint several times larger than necessary.
    const enrollments = await prisma.enrollment.findMany({
      where,
      select: {
        id: true,
        status: true,
        progress: true,
        requestMessage: true,
        responseMessage: true,
        reviewedAt: true,
        enrolledAt: true,
        userId: true,
        courseId: true,
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
            thumbnail: true,
            price: true,
            category: true,
            semester: true,
            duration: true,
            isPublished: true,
            instructor: {
              select: { id: true, name: true, email: true },
            },
            syllabus: {
              orderBy: { orderIndex: 'asc' },
              select: {
                id: true,
                title: true,
                orderIndex: true,
                topics: {
                  orderBy: { orderIndex: 'asc' },
                  select: { id: true, title: true, orderIndex: true },
                },
              },
            },
            _count: {
              select: { enrollments: true, videos: true },
            },
          },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    })

    // Only show course content (videos, syllabus) for APPROVED enrollments
    const sanitized = enrollments.map(enrollment => {
      if (enrollment.status !== 'APPROVED') {
        const { course, ...rest } = enrollment
        return {
          ...rest,
          course: {
            ...course,
            syllabus: []
          }
        }
      }
      return enrollment
    })

    // Per-user data: never cache publicly.
    return NextResponse.json(sanitized, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    console.error('Error fetching enrollments:', error)
    return NextResponse.json({ error: 'Failed to fetch enrollments' }, { status: 500 })
  }
}