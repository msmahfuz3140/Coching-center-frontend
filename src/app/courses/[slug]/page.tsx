import CourseDetailsClient from './CourseDetailsClient'

/**
 * The course page UI is a client component that loads course data from the
 * public API. The rendered HTML shell is therefore identical for every
 * visitor, so we can pre-render it (ISR) instead of regenerating it on the
 * server for every request.
 */
export const revalidate = 3600

export async function generateStaticParams() {
  try {
    const { prisma } = await import('@/lib/prisma')
    const courses = await prisma.course.findMany({
      where: { isPublished: true },
      select: { slug: true },
    })
    return courses.map((course) => ({ slug: course.slug }))
  } catch {
    // A build without database access can still succeed; missing pages are
    // generated on demand and then cached by ISR.
    return []
  }
}

export default function CourseDetailsPage() {
  return <CourseDetailsClient />
}
