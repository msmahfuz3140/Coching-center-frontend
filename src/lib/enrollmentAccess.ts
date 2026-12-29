/**
 * Pure enrollment-access rules shared by API routes and unit tests.
 *
 * The database row is the single source of truth: a student has course
 * access if and only if their enrollment status is APPROVED (admins and the
 * course instructor always have access). Nothing here reads cache, session
 * storage or client state, so approval survives refresh, logout/login and
 * server restarts until an admin explicitly revokes it.
 */

export const ENROLLMENT_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'REVOKED'] as const
export type EnrollmentStatus = (typeof ENROLLMENT_STATUSES)[number]

export function isEnrollmentStatus(value: unknown): value is EnrollmentStatus {
  return typeof value === 'string' && (ENROLLMENT_STATUSES as readonly string[]).includes(value)
}

export function hasCourseAccess(input: {
  role?: string | null
  isInstructor?: boolean
  enrollmentStatus?: string | null
}): boolean {
  if (input.role === 'ADMIN' || input.role === 'superadmin') return true
  if (input.isInstructor) return true
  return input.enrollmentStatus === 'APPROVED'
}

/**
 * Allowed admin transitions. APPROVED -> REVOKED is the only way access is
 * removed; REJECTED/REVOKED can be re-approved; a student may re-request
 * after REJECTED/REVOKED (handled in the student endpoint).
 */
const TRANSITIONS: Record<EnrollmentStatus, EnrollmentStatus[]> = {
  PENDING: ['APPROVED', 'REJECTED'],
  APPROVED: ['REVOKED'],
  REJECTED: ['APPROVED', 'PENDING'],
  REVOKED: ['APPROVED', 'PENDING'],
}

export function canTransition(from: string, to: string): boolean {
  if (!isEnrollmentStatus(from) || !isEnrollmentStatus(to)) return false
  if (from === to) return true // idempotent re-apply (e.g. double click)
  return TRANSITIONS[from].includes(to)
}

export interface CourseAccessDiff {
  /** True when the client's snapshot no longer matches the database. */
  stale: boolean
  grant: string[]
  revoke: string[]
}

/**
 * Diff for the admin "Course access" modal.
 *
 * The client must send the approved-course snapshot it loaded
 * (`expectedApprovedCourseIds`). If the database has changed since (another
 * admin approved/revoked in the meantime, or the modal failed to load), the
 * save is rejected as stale instead of silently deleting approvals that were
 * never shown in the checkbox list — the old full-replace behaviour that
 * made approvals disappear.
 */
export function diffCourseAccess(
  existingApprovedIds: string[],
  selectedIds: string[],
  expectedApprovedIds: string[] | undefined
): CourseAccessDiff {
  const existing = new Set(existingApprovedIds)
  const selected = new Set(selectedIds)

  if (expectedApprovedIds !== undefined) {
    const expected = new Set(expectedApprovedIds)
    const sameSnapshot =
      expected.size === existing.size && [...expected].every((id) => existing.has(id))
    if (!sameSnapshot) {
      return { stale: true, grant: [], revoke: [] }
    }
  }

  return {
    stale: false,
    grant: [...selected].filter((id) => !existing.has(id)),
    revoke: [...existing].filter((id) => !selected.has(id)),
  }
}

/** Normalize an unknown JSON value into a clean, de-duplicated id list. */
export function normalizeIdList(value: unknown, max = 500): string[] | null {
  if (!Array.isArray(value)) return null
  const ids = Array.from(
    new Set(value.filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64))
  )
  return ids.length <= max ? ids : null
}
