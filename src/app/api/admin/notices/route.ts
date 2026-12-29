import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { notifyEnrolledStudents } from '@/lib/notifyStudents'

// GET /api/admin/notices - Get all notices (admin only)
export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if ((session.user as { isBlocked?: boolean }).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }
    if ((session.user as { role?: string })?.role !== 'ADMIN' && (session.user as { role?: string })?.role !== 'superadmin') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const notices = await prisma.notice.findMany({
      include: {
        author: {
          select: { id: true, name: true, email: true }
        },
        course: {
          select: { id: true, title: true, slug: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    // Admin data: never cached by browsers or the CDN.
    return NextResponse.json(
      { success: true, notices },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch (error) {
    console.error('Error fetching notices:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch notices' }, { status: 500 })
  }
}

// POST /api/admin/notices - Create a notice
export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if ((session.user as { isBlocked?: boolean }).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }

    const userRole = (session.user as { role?: string })?.role
    if (userRole !== 'ADMIN' && userRole !== 'superadmin') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { title, content, priority, courseId, image } = body

    if (!title || !content) {
      return NextResponse.json({ success: false, error: 'Title and content are required' }, { status: 400 })
    }

    // courseId is optional - if empty string or not provided, set to null
    const finalCourseId = courseId && courseId !== '' ? courseId : null

    const notice = await prisma.notice.create({
      data: {
        title,
        content,
        image: image || null,
        priority: priority || 'normal',
        authorId: session.user.id,
        courseId: finalCourseId,
      },
      include: {
        author: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, title: true } }
      }
    })


    // â”€â”€ Fan-out: create notifications for enrolled students â”€â”€
    try {
      let recipientIds: string[] = []

      if (finalCourseId) {
        const enrollments = await prisma.enrollment.findMany({
          where: { courseId: finalCourseId, status: 'APPROVED' },
          select: { userId: true }
        })
        recipientIds = enrollments.map(e => e.userId).filter(id => id !== session.user.id)
      } else {
        const students = await prisma.user.findMany({
          where: { role: 'STUDENT' },
          select: { id: true }
        })
        recipientIds = students.map(u => u.id)
      }

      if (recipientIds.length > 0) {
        await prisma.notification.createMany({
          data: recipientIds.map(userId => ({
            type: 'notice',
            title: `New Notice: ${title}`,
            message: notice.course
              ? `${notice.course.title}: ${content.slice(0, 120)}${content.length > 120 ? 'â€¦' : ''}`
              : content.slice(0, 120) + (content.length > 120 ? 'â€¦' : ''),
            userId,
            courseId: finalCourseId,
          }))
        })
      }
    } catch (notifErr) {
      console.error('Notification fan-out error:', notifErr)
    }

    return NextResponse.json({ success: true, notice }, { status: 201 })
  } catch (error) {
    console.error('Error creating notice:', error)
    return NextResponse.json({ success: false, error: 'Failed to create notice' }, { status: 500 })
  }
}

// PATCH /api/admin/notices - Update a notice
export async function PATCH(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if ((session.user as { isBlocked?: boolean }).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }

    const userRole = (session.user as { role?: string })?.role
    if (userRole !== 'ADMIN' && userRole !== 'superadmin') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { id, title, content, priority, courseId, image } = body

    if (!id) {
      return NextResponse.json({ success: false, error: 'Notice ID is required' }, { status: 400 })
    }

    const existingNotice = await prisma.notice.findUnique({ where: { id } })
    if (!existingNotice) {
      return NextResponse.json({ success: false, error: 'Notice not found' }, { status: 404 })
    }

    const data: Record<string, unknown> = {}
    if (title) data.title = title
    if (content) data.content = content
    if (priority) data.priority = priority
    if (image !== undefined) data.image = image || null
    if (courseId !== undefined) {
      data.courseId = courseId && courseId !== '' ? courseId : null
    }

    const notice = await prisma.notice.update({
      where: { id },
      data,
      include: {
        author: { select: { id: true, name: true, email: true } },
        course: { select: { id: true, title: true } }
      }
    })

    try {
      const finalCourseId = notice.courseId
      if (finalCourseId) {
        await notifyEnrolledStudents({
          courseId: finalCourseId,
          type: 'notice',
          title: `Notice Updated: ${notice.title}`,
          message: notice.course
            ? `${notice.course.title}: ${notice.content.slice(0, 120)}${notice.content.length > 120 ? 'â€¦' : ''}`
            : notice.content.slice(0, 120) + (notice.content.length > 120 ? 'â€¦' : ''),
          excludeUserId: session.user.id,
        })
      } else {
        const students = await prisma.user.findMany({
          where: { role: 'STUDENT' },
          select: { id: true },
        })
        const recipientIds = students.map((u) => u.id).filter((uid) => uid !== session.user.id)
        if (recipientIds.length > 0) {
          await prisma.notification.createMany({
            data: recipientIds.map((userId) => ({
              type: 'notice',
              title: `Notice Updated: ${notice.title}`,
              message: notice.content.slice(0, 120) + (notice.content.length > 120 ? 'â€¦' : ''),
              userId,
              courseId: null,
            })),
          })
        }
      }
    } catch (notifErr) {
      console.error('Notice update notification error:', notifErr)
    }

    return NextResponse.json({ success: true, notice })
  } catch (error) {
    console.error('Error updating notice:', error)
    return NextResponse.json({ success: false, error: 'Failed to update notice' }, { status: 500 })
  }
}

// DELETE /api/admin/notices?id=xxx - Delete a notice
export async function DELETE(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers })
    if (!session?.user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    if ((session.user as { isBlocked?: boolean }).isBlocked) {
      return NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 })
    }

    const userRole = (session.user as { role?: string })?.role
    if (userRole !== 'ADMIN' && userRole !== 'superadmin') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ success: false, error: 'Notice ID is required' }, { status: 400 })
    }

    await prisma.notice.delete({ where: { id } })
    return NextResponse.json({ success: true, message: 'Notice deleted' })
  } catch (error) {
    console.error('Error deleting notice:', error)
    return NextResponse.json({ success: false, error: 'Failed to delete notice' }, { status: 500 })
  }
}