import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/courses - Get all published courses (public)
// Public and non-personalized: safe to cache at the CDN. No session lookup is
// needed here, which keeps this endpoint free of auth/DB overhead.
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const semester = searchParams.get('semester')
    const search = searchParams.get('search')

    // Build filter
    const where: any = {
      isPublished: true, // Only show published courses to public
    }

    if (category) {
      where.category = category
    }

    if (semester) {
      const semNum = Number(semester)
      if (!Number.isNaN(semNum)) {
        where.semester = semNum
      }
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ]
    }

    // Only send the fields the catalogue UI renders. Avoids shipping syllabus,
    // requirements and other heavy course data on every list request.
    const courses = await prisma.course.findMany({
      where,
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
          select: { id: true, name: true, email: true, phone: true },
        },
        _count: {
          select: { enrollments: true, videos: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Public, non-personalized list: cache in the browser/CDN and serve stale
    // while revalidating so repeated visits never hit the function.
    return NextResponse.json(courses, {
      headers: {
        'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
      },
    })
  } catch (error) {
    console.error('Error fetching courses:', error)
    return NextResponse.json({ error: 'Failed to fetch courses' }, { status: 500 })
  }
}
