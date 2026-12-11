import { redirect } from 'next/navigation'

/**
 * Legacy Express-backed page. Enrollment requests now live in the
 * unified admin enrollments screen, so keep old bookmarks working.
 */
export default function AdminRequestsPage() {
  redirect('/admin/enrollments')
}
