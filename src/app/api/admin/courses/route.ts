import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/admin/courses - List all courses
export async function GET(request: Request) {
  try {

    const session = await auth.api.getSession({ 
      headers: request.headers 
    })
    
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

    const courses = await prisma.course.findMany({
      include: {
        instructor: {
          select: { id: true, name: true, email: true }
        },
        syllabus: {
          orderBy: { orderIndex: 'asc' }
        },
        _count: {
          select: { enrollments: true, videos: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    // Admin data: never cached by browsers or the CDN.
    return NextResponse.json(courses, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('Error fetching courses:', error)
    return NextResponse.json({ error: 'Failed to fetch courses' }, { status: 500 })
  }
}

// POST /api/admin/courses - Create new course
export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ 
      headers: request.headers 
    })
    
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
    const {
      title,
      slug,
      description,
      thumbnail,
      price,
      category,
      semester,
      duration,
      requirements,
      isPublished
    } = body

    // Validate required fields
    if (!title || !category) {
      return NextResponse.json(
        { error: 'Title and category are required' },
        { status: 400 }
      )
    }

    let finalSlug = (slug || '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9\u0980-\u09FF-]/g, '')

    if (!finalSlug) {
      finalSlug = title
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9\u0980-\u09FF-]/g, '') || `course-${Date.now()}`
    }

    // Check if slug already exists; if so, make it unique
    const existingCourse = await prisma.course.findUnique({
      where: { slug: finalSlug }
    })

    if (existingCourse) {
      finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`
    }

    const course = await prisma.course.create({
      data: {
        title,
        slug: finalSlug,
        description,
        thumbnail,
        price: price || 0,
        category,
        semester,
        duration,
        requirements: requirements || [],
        isPublished: isPublished || false,
        instructorId: session.user.id
      },
      include: {
        instructor: {
          select: { id: true, name: true, email: true }
        }
      }
    })

    // The public catalogue is statically rendered; refresh it right away
    // instead of waiting for the ISR window to expire.
    revalidatePath('/courses')

    return NextResponse.json(course, { status: 201 })
  } catch (error) {
    console.error('Error creating course:', error)
    return NextResponse.json({ error: 'Failed to create course' }, { status: 500 })
  }
}