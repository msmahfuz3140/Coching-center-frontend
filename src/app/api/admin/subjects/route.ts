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

function cleanDescription(value: unknown): string | null | undefined {
  if (value === undefined) return undefined
  if (value === null) return null
  if (typeof value !== 'string') return undefined
  const description = value.trim()
  if (!description) return null
  return description.slice(0, MAX_DESCRIPTION_LENGTH)
}

// GET /api/admin/subjects?courseId=xxx - List subject folders for a course
export async function GET(request: Request) {
  try {
    const guard = await requireAdmin(request)
    if (guard.error) return guard.error

    const { searchParams } = new URL(request.url)
    const courseId = searchParams.get('courseId')
    if (!courseId) {
      return NextResponse.json({ error: 'courseId is required' }, { status: 400 })
    }

    const subjects = await prisma.subject.findMany({
      where: { courseId },
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
      include: { _count: { select: { videos: true } } },
    })

    return NextResponse.json(subjects, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('Error fetching subjects:', error)
    return NextResponse.json({ error: 'Failed to fetch subject folders' }, { status: 500 })
  }
}

// POST /api/admin/subjects - Create a subject folder inside a course
export async function POST(request: Request) {
  try {
    const guard = await requireAdmin(request)
    if (guard.error) return guard.error

    const body = await request.json()
    const courseId = typeof body.courseId === 'string' ? body.courseId : ''
    const name = cleanName(body.name)
    const description = cleanDescription(body.description)

    if (!courseId) {
      return NextResponse.json({ error: 'courseId is required' }, { status: 400 })
    }
    if (!name) {
      return NextResponse.json(
        { error: `Folder name is required (max ${MAX_NAME_LENGTH} characters)` },
        { status: 400 }
      )
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true },
    })
    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }

    // Mongo unique indexes are case-sensitive; enforce case-insensitive uniqueness here.
    const siblings = await prisma.subject.findMany({
      where: { courseId },
      select: { id: true, name: true },
    })
    const duplicate = siblings.some((s) => s.name.toLowerCase() === name.toLowerCase())
    if (duplicate) {
      return NextResponse.json(
        { error: `A folder named "${name}" already exists in this course` },
        { status: 409 }
      )
    }

    let orderIndex = siblings.length
    if (body.orderIndex !== undefined && body.orderIndex !== null && body.orderIndex !== '') {
      const parsed = Number(body.orderIndex)
      if (Number.isFinite(parsed) && parsed >= 0) orderIndex = Math.floor(parsed)
    }

    const subject = await prisma.subject.create({
      data: {
        courseId,
        name,
        description: description ?? null,
        orderIndex,
      },
      include: { _count: { select: { videos: true } } },
    })

    return NextResponse.json(subject, { status: 201 })
  } catch (error) {
    console.error('Error creating subject:', error)
    return NextResponse.json({ error: 'Failed to create subject folder' }, { status: 500 })
  }
}
