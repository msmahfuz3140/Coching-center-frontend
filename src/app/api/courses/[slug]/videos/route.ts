import { NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const DEFAULT_PAGE_SIZE = 12
const MAX_PAGE_SIZE = 50

const videoSelect = {
  id: true,
  title: true,
  description: true,
  youtubeUrl: true,
  duration: true,
  orderIndex: true,
  isFree: true,
  subjectId: true,
} as const

// GET /api/courses/[slug]/videos?subjectId=xxx&page=1&limit=12
// Returns one subject folder's videos (never mixed). subjectId=uncategorized
// returns legacy videos that were uploaded before subject folders existed.
export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params
    const { searchParams } = new URL(request.url)
    const subjectId = searchParams.get('subjectId')

    if (!subjectId) {
      return NextResponse.json({ error: 'subjectId is required' }, { status: 400 })
    }

    const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10)
    const parsedLimit = Number.parseInt(searchParams.get('limit') || String(DEFAULT_PAGE_SIZE), 10)
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, MAX_PAGE_SIZE)
      : DEFAULT_PAGE_SIZE

    const session = await auth.api.getSession({ headers: request.headers })
    if (session?.user && (session.user as { isBlocked?: boolean }).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }

    const course = await prisma.course.findUnique({
      where: { slug },
      select: { id: true, isPublished: true, instructorId: true },
    })
    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }

    const role = (session?.user as { role?: string } | undefined)?.role
    const isInstructor = !!session?.user && course.instructorId === session.user.id

    if (!course.isPublished && role !== 'ADMIN' && role !== 'superadmin' && !isInstructor) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    let subject: { id: string; name: string; description: string | null } | null = null
    let where: Prisma.VideoWhereInput

    if (subjectId === 'uncategorized') {
      // Legacy videos were saved before `subjectId` existed, so the field is
      // missing entirely (not null). Match both shapes for compatibility.
      where = {
        courseId: course.id,
        OR: [{ subjectId: null }, { subjectId: { isSet: false } }],
      }
    } else {
      subject = await prisma.subject.findFirst({
        where: { id: subjectId, courseId: course.id },
        select: { id: true, name: true, description: true },
      })
      if (!subject) {
        return NextResponse.json({ error: 'Subject folder not found in this course' }, { status: 404 })
      }
      where = { courseId: course.id, subjectId: subject.id }
    }

    let hasAccess = role === 'ADMIN' || role === 'superadmin' || isInstructor
    if (!hasAccess && session?.user) {
      const enrollment = await prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: session.user.id,
            courseId: course.id,
          },
        },
        select: { status: true },
      })
      hasAccess = enrollment?.status === 'APPROVED'
    }

    const [total, rows] = await Promise.all([
      prisma.video.count({ where }),
      prisma.video.findMany({
        where,
        orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: videoSelect,
      }),
    ])

    // Paid content stays locked unless the student has approved access.
    const videos = rows.map((video) =>
      hasAccess || video.isFree
        ? video
        : { ...video, youtubeUrl: '', description: null }
    )

    return NextResponse.json(
      {
        subject,
        videos,
        total,
        page,
        limit,
        hasMore: page * limit < total,
        hasAccess,
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (error) {
    console.error('Error fetching subject videos:', error)
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 })
  }
}
