import { prisma } from '@/lib/prisma'
import CoursesClient, { type Course } from './CoursesClient'

/**
 * The public catalogue has no user-specific data, so it is generated on the
 * server and revalidated every 5 minutes instead of being fetched by every
 * visitor. The HTML is served from the CDN, which removes one serverless
 * invocation (and its origin transfer) per page view. Client-side filtering
 * still works exactly as before.
 */
export const revalidate = 300

async function getPublishedCourses(): Promise<Course[]> {
  try {
    const courses = await prisma.course.findMany({
      where: { isPublished: true },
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
          select: { id: true, name: true } // no instructor PII in the public catalogue,
        },
        _count: {
          select: { enrollments: true, videos: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
    return courses as Course[]
  } catch (error) {
    // A build or revalidation without database access must not fail the page.
    // The client falls back to /api/courses in that case.
    console.error('Error loading courses for static render:', error)
    return []
  }
}

export default async function CoursesPage() {
  const courses = await getPublishedCourses()
  return <CoursesClient initialCourses={courses} />
}
