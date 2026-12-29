import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  hasCourseAccess,
  canTransition,
  diffCourseAccess,
  normalizeIdList,
} from '../src/lib/enrollmentAccess.ts'
import { checkRateLimit } from '../src/lib/rateLimit.ts'

test('approved student has access; pending/rejected/revoked do not', () => {
  assert.equal(hasCourseAccess({ enrollmentStatus: 'APPROVED' }), true)
  for (const s of ['PENDING', 'REJECTED', 'REVOKED', null, undefined, 'approved']) {
    assert.equal(hasCourseAccess({ enrollmentStatus: s }), false, String(s))
  }
  assert.equal(hasCourseAccess({ role: 'ADMIN' }), true)
  assert.equal(hasCourseAccess({ isInstructor: true }), true)
})

test('transitions: approve, revoke, re-approve; no silent un-approve', () => {
  assert.equal(canTransition('PENDING', 'APPROVED'), true)
  assert.equal(canTransition('PENDING', 'REJECTED'), true)
  assert.equal(canTransition('APPROVED', 'REVOKED'), true)
  assert.equal(canTransition('APPROVED', 'PENDING'), false)
  assert.equal(canTransition('APPROVED', 'REJECTED'), false)
  assert.equal(canTransition('REJECTED', 'APPROVED'), true)
  assert.equal(canTransition('REVOKED', 'APPROVED'), true)
  assert.equal(canTransition('REVOKED', 'PENDING'), true)
})

test('course-access diff grants/revokes only the delta', () => {
  const d = diffCourseAccess(['a', 'b'], ['b', 'c'], ['a', 'b'])
  assert.deepEqual(d, { stale: false, grant: ['c'], revoke: ['a'] })
})

test('stale snapshot (incl. empty failed load) changes nothing', () => {
  // Modal failed to load -> expected [] while DB has approvals: must be stale,
  // never a mass-revoke. This was the approval-disappearing bug.
  const d = diffCourseAccess(['a', 'b'], [], [])
  assert.equal(d.stale, true)
  assert.deepEqual(d.grant, [])
  assert.deepEqual(d.revoke, [])
  // Another admin approved 'c' after the modal opened.
  assert.equal(diffCourseAccess(['a', 'c'], ['a'], ['a']).stale, true)
})

test('intentional revoke-all with matching snapshot works', () => {
  const d = diffCourseAccess(['a', 'b'], [], ['b', 'a'])
  assert.deepEqual(d, { stale: false, grant: [], revoke: ['a', 'b'] })
})

test('normalizeIdList dedupes and rejects junk', () => {
  assert.deepEqual(normalizeIdList(['a', 'a', '', 3, 'b']), ['a', 'b'])
  assert.equal(normalizeIdList('a'), null)
  assert.equal(normalizeIdList(undefined), null)
})

test('rate limiter blocks after limit and resets after window', () => {
  const key = `test-${Date.now()}`
  assert.equal(checkRateLimit(key, 2, 1000, 0).allowed, true)
  assert.equal(checkRateLimit(key, 2, 1000, 1).allowed, true)
  assert.equal(checkRateLimit(key, 2, 1000, 2).allowed, false)
  assert.equal(checkRateLimit(key, 2, 1000, 2000).allowed, true)
})
