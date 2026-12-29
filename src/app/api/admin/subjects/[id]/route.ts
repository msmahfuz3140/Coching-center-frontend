import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const MAX_NAME_LENGTH = 80
const MAX_DESCRIPTION_LENGTH = 500

async function requireAdmin(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session?.user) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) } as const
  }
    if ((session.user as { isBlocked?: boolean }).isBlocked) {
      return { error: NextResponse.json({ error: 'Your account has been blocked.' }, { status: 403 }) } as const
    }
  if ((session.user as { role?: string })?.role !== 'ADMIN' && (session.user as { role?: string })?.role !== 'superadmin') {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) } as const
  }
  return { session } as const
}

function cleanName(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const name = value.trim().replace(/\s+/g, ' ')
  if (!name || name.length > MAX_NAME_LENGTH) return null
  return name
}

// PATCH /api/admin/subjects/[id] - Rename / edit a subject folder
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireAdmin(request)
    if (guard.error) return guard.error

    const { id } = await context.params
    const existing = await prisma.subject.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Subject folder not found' }, { status: 404 })
    }

    const body = await request.json()
    const data: { name?: string; description?: string | null; orderIndex?: number } = {}

    if (body.name !== undefined) {
      const name = cleanName(body.name)
      if (!name) {
        return NextResponse.json(
          { error: `Folder name is required (max ${MAX_NAME_LENGTH} characters)` },
          { status: 400 }
        )
      }

      const siblings = await prisma.subject.findMany({
        where: { courseId: existing.courseId, NOT: { id } },
        select: { name: true },
      })
      if (siblings.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
        return NextResponse.json(
          { error: `A folder named "${name}" already exists in this course` },
          { status: 409 }
        )
      }
      data.name = name
    }

    if (body.description !== undefined) {
      if (body.description === null) {
        data.description = null
      } else if (typeof body.description === 'string') {
        const description = body.description.trim()
        data.description = description ? description.slice(0, MAX_DESCRIPTION_LENGTH) : null
      }
    }

    if (body.orderIndex !== undefined) {
      const parsed = Number(body.orderIndex)
      if (Number.isFinite(parsed) && parsed >= 0) data.orderIndex = Math.floor(parsed)
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })
    }

    const updated = await prisma.subject.update({
      where: { id },
      data,
      include: { _count: { select: { videos: true } } },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error updating subject:', error)
    return NextResponse.json({ error: 'Failed to update subject folder' }, { status: 500 })
  }
}

// DELETE /api/admin/subjects/[id]?force=true - Delete a folder.
// Without force, folders that still contain videos are protected (409).
// With force, videos are moved to "Uncategorized" so no content is lost.
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireAdmin(request)
    if (guard.error) return guard.error

    const { id } = await context.params
    const existing = await prisma.subject.findUnique({
      where: { id },
      select: { id: true, name: true, courseId: true },
    })
    if (!existing) {
      return NextResponse.json({ error: 'Subject folder not found' }, { status: 404 })
    }

    const videoCount = await prisma.video.count({ where: { subjectId: id } })
    const force = new URL(request.url).searchParams.get('force') === 'true'

    if (videoCount > 0 && !force) {
      return NextResponse.json(
        {
          error: `"${existing.name}" contains ${videoCount} video${videoCount === 1 ? '' : 's'}. Move or delete them first, or confirm to move them to Uncategorized.`,
          videoCount,
          requiresForce: true,
        },
        { status: 409 }
      )
    }

    if (videoCount > 0) {
      await prisma.video.updateMany({
        where: { subjectId: id },
        data: { subjectId: null },
      })
    }

    await prisma.subject.delete({ where: { id } })

    return NextResponse.json({ success: true, movedVideos: videoCount })
  } catch (error) {
    console.error('Error deleting subject:', error)
    return NextResponse.json({ error: 'Failed to delete subject folder' }, { status: 500 })
  }
}
