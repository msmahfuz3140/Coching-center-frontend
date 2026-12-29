import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// Responses vary per user (video sanitization + enrollment status), so they
// must never be served from a browser/CDN cache: a cached payload could show
// a lock after approval, or leak unlocked URLs after revocation/logout.
const PRIVATE_CACHE = { 'Cache-Control': 'private, no-store' }

// GET /api/courses/[slug] - Get public course details
export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const params = await context.params
    const session = await auth.api.getSession({
      headers: request.headers
    })

    if (session?.user && (session.user as any).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }

    const course = await prisma.course.findUnique({
      where: { slug: params.slug },
      include: {
        instructor: {
          select: { id: true, name: true, email: true, phone: true }
        },
        syllabus: {
          orderBy: { orderIndex: 'asc' },
          include: {
            topics: {
              orderBy: { orderIndex: 'asc' }
            }
          }
        },
        subjects: {
          orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
          include: {
            _count: { select: { videos: true } }
          }
        },
        // Only legacy videos (no subject folder) are rendered directly from
        // this payload. Subject videos load page-by-page from
        // /api/courses/[slug]/videos, so including them here duplicated data.
        videos: {
          where: {
            OR: [{ subjectId: null }, { subjectId: { isSet: false } }],
          },
          orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
          select: {
            id: true,
            title: true,
            description: true,
            youtubeUrl: true,
            duration: true,
            orderIndex: true,
            isFree: true,
            subjectId: true,
          },
        },
        _count: {
          select: { enrollments: true, videos: true }
        }
      }
    })

    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }

    // If not published, only allow admin or instructor to view
    if (!course.isPublished) {
      if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }

      const userRole = (session.user as { role?: string })?.role
      const isInstructor = course.instructorId === session.user.id

      if (userRole !== 'ADMIN' && userRole !== 'superadmin' && !isInstructor) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
    }

    // Enrolled access control (course-locked content)
    // - Admin always has access
    // - Others: only APPROVED enrollment gets full video payload
    // - Not approved: keep course+syllabus metadata, but sanitize videos so youtubeUrl/content are not leaked

    const user = session?.user
    const isInstructor = !!user && course.instructorId === user.id
    if (user && user.role !== 'ADMIN' && user.role !== 'superadmin' && !isInstructor) {
      const approvedEnrollment = await prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: user.id,
            courseId: course.id,
          },
        },
        select: { status: true },
      })

      const isApproved = approvedEnrollment?.status === 'APPROVED'
      if (isApproved) {
        return NextResponse.json(
          { ...course, hasAccess: true, enrollmentStatus: 'APPROVED' },
          { headers: PRIVATE_CACHE }
        )
      }
      if (!isApproved) {
        const sanitizedVideos = (course.videos || []).map((v) => ({
          ...v,
          youtubeUrl: v.isFree ? v.youtubeUrl : '',
          description: v.isFree ? v.description : null,
        }))

        return NextResponse.json(
          {
            ...course,
            videos: sanitizedVideos,
            hasAccess: false,
            enrollmentStatus: approvedEnrollment?.status ?? null,
          },
          { headers: PRIVATE_CACHE }
        )
      }
    }

    // If no session/user: also sanitize paid videos, allow isFree preview videos
    if (!user) {
      const sanitizedVideos = (course.videos || []).map((v) => ({
        ...v,
        youtubeUrl: v.isFree ? v.youtubeUrl : '',
        description: v.isFree ? v.description : null,
      }))
      return NextResponse.json(
        {
          ...course,
          videos: sanitizedVideos,
          hasAccess: false,
          enrollmentStatus: null,
        },
        { headers: PRIVATE_CACHE }
      )
    }

    // Admin / superadmin / instructor
    return NextResponse.json(
      { ...course, hasAccess: true, enrollmentStatus: null },
      { headers: PRIVATE_CACHE }
    )
  } catch (error) {

    console.error('Error fetching course:', error)
    return NextResponse.json({ error: 'Failed to fetch course' }, { status: 500 })
  }
}