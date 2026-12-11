import { redirect } from 'next/navigation'

/**
 * Legacy Express-backed course CRUD page. Course management is handled by
 * the Prisma-backed /admin/courses screen (which also links to video folders).
 */
export default function AdminCoursesManagePage() {
  redirect('/admin/courses')
}
