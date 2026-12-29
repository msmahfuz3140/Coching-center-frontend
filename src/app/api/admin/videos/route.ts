import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notifyEnrolledStudents } from '@/lib/notifyStudents'

// GET /api/admin/videos?courseId=xxx - Get videos for a course
export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if ((session.user as { isBlocked?: boolean }).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }

    const guardRole = (session.user as { role?: string })?.role
    if (guardRole !== 'ADMIN' && guardRole !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const courseId = searchParams.get('courseId')

    if (!courseId) {
      return NextResponse.json({ error: 'courseId is required' }, { status: 400 })
    }

    const videos = await prisma.video.findMany({
      where: { courseId },
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
      include: {
        subject: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(videos, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('Error fetching videos:', error)
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 })
  }
}

// POST /api/admin/videos - Create a video (must belong to a subject folder)
export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if ((session.user as { isBlocked?: boolean }).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }

    const userRole = (session.user as { role?: string })?.role
    if (userRole !== 'ADMIN' && userRole !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { title, description, youtubeUrl, duration, orderIndex, isFree, courseId, subjectId } = body

    if (!title || !youtubeUrl || !courseId) {
      return NextResponse.json({ error: 'Title, youtubeUrl, and courseId are required' }, { status: 400 })
    }

    if (!subjectId) {
      return NextResponse.json(
        { error: 'Subject folder is required. Create a folder first, then upload the video.' },
        { status: 400 }
      )
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, title: true },
    })
    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }

    const subject = await prisma.subject.findFirst({
      where: { id: subjectId, courseId },
      select: { id: true, name: true },
    })
    if (!subject) {
      return NextResponse.json({ error: 'Invalid subject folder for this course' }, { status: 400 })
    }

    // Convert YouTube URL to embed format
    const embedUrl = convertToEmbedUrl(youtubeUrl)

    const parsedOrderIndex =
      orderIndex === undefined || orderIndex === null || orderIndex === ''
        ? null
        : Number.parseInt(String(orderIndex), 10)
    const finalOrderIndex =
      parsedOrderIndex !== null && Number.isFinite(parsedOrderIndex) && parsedOrderIndex >= 0
        ? parsedOrderIndex
        : await prisma.video.count({ where: { courseId, subjectId: subject.id } })

    const video = await prisma.video.create({
      data: {
        title,
        description,
        youtubeUrl: embedUrl,
        duration: duration ? parseInt(duration) : null,
        orderIndex: finalOrderIndex,
        isFree: isFree || false,
        courseId,
        subjectId: subject.id,
      }
    })

    // â”€â”€ Notify enrolled students â”€â”€
    try {
      await notifyEnrolledStudents({
        courseId,
        type: 'video',
        title: 'New Video Added',
        message: `"${title}" has been added to ${course.title} Â· ${subject.name}`,
        excludeUserId: session.user.id,
      })
    } catch (notifErr) {
      console.error('Video notification error:', notifErr)
    }

    return NextResponse.json(video, { status: 201 })
  } catch (error) {
    console.error('Error creating video:', error)
    return NextResponse.json({ error: 'Failed to create video' }, { status: 500 })
  }
}

// PATCH /api/admin/videos - Update a video (including moving it between folders)
export async function PATCH(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if ((session.user as { isBlocked?: boolean }).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }

    const userRole = (session.user as { role?: string })?.role
    if (userRole !== 'ADMIN' && userRole !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { id, title, description, youtubeUrl, duration, orderIndex, isFree, subjectId } = body

    if (!id) {
      return NextResponse.json({ error: 'Video ID is required' }, { status: 400 })
    }

    const existing = await prisma.video.findUnique({
      where: { id },
      select: { id: true, courseId: true },
    })
    if (!existing) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 })
    }

    const updateData: Record<string, unknown> = {}
    if (title) updateData.title = title
    if (description !== undefined) updateData.description = description
    if (youtubeUrl) updateData.youtubeUrl = convertToEmbedUrl(youtubeUrl)
    if (duration !== undefined) updateData.duration = parseInt(duration)
    if (orderIndex !== undefined) updateData.orderIndex = orderIndex
    if (isFree !== undefined) updateData.isFree = isFree

    if (subjectId !== undefined) {
      if (subjectId === null || subjectId === '') {
        // Legacy / uncategorized videos may keep no folder.
        updateData.subjectId = null
      } else {
        const subject = await prisma.subject.findFirst({
          where: { id: subjectId, courseId: existing.courseId },
          select: { id: true },
        })
        if (!subject) {
          return NextResponse.json({ error: 'Invalid subject folder for this course' }, { status: 400 })
        }
        updateData.subjectId = subject.id
      }
    }

    const video = await prisma.video.update({
      where: { id },
      data: updateData
    })

    // â”€â”€ Notify enrolled students â”€â”€
    try {
      const [course, subject] = await Promise.all([
        prisma.course.findUnique({ where: { id: video.courseId }, select: { title: true } }),
        video.subjectId
          ? prisma.subject.findUnique({ where: { id: video.subjectId }, select: { name: true } })
          : Promise.resolve(null),
      ])
      await notifyEnrolledStudents({
        courseId: video.courseId,
        type: 'video',
        title: 'New Video Updated',
        message: `"${video.title}" was updated in ${course?.title || 'your course'}${subject ? ` Â· ${subject.name}` : ''}`,
        excludeUserId: session.user.id,
      })
    } catch (notifErr) {
      console.error('Video update notification error:', notifErr)
    }

    return NextResponse.json(video)
  } catch (error) {
    console.error('Error updating video:', error)
    return NextResponse.json({ error: 'Failed to update video' }, { status: 500 })
  }
}

// DELETE /api/admin/videos?id=xxx - Delete a video
export async function DELETE(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if ((session.user as { isBlocked?: boolean }).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }

    const userRole = (session.user as { role?: string })?.role
    if (userRole !== 'ADMIN' && userRole !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Video ID is required' }, { status: 400 })
    }

    await prisma.video.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting video:', error)
    return NextResponse.json({ error: 'Failed to delete video' }, { status: 500 })
  }
}

// Helper: Convert YouTube URL to embed format
function convertToEmbedUrl(url: string): string {
  // Already an embed URL
  if (url.includes('youtube.com/embed/')) return url

  // youtube.com/watch?v=VIDEO_ID
  const watchMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/)
  if (watchMatch) {
    return `https://www.youtube.com/embed/${watchMatch[1]}`
  }

  // Just a video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(url.trim())) {
    return `https://www.youtube.com/embed/${url.trim()}`
  }

  return url
}
