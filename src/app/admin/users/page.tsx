'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { getSessionShared } from '@/lib/sessionClient'
import DashboardLayout from '@/components/layout/DashboardLayout'
import ConfirmModal from '@/components/ui/ConfirmModal'
import PageHeader from '@/components/ui/PageHeader'
import StatCard from '@/components/ui/StatCard'
import Avatar from '@/components/ui/Avatar'
import EmptyState from '@/components/ui/EmptyState'
import Pagination from '@/components/ui/Pagination'
import { Skeleton, SkeletonTable } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import {
  Ban,
  BookOpen,
  CheckCircle2,
  Download,
  GraduationCap,
  Mail,
  Search,
  ShieldCheck,
  Trash2,
  UserCog,
  UserRound,
  UserX,
  Users,
  X,
} from 'lucide-react'

type UserRow = {
  id: string
  name: string | null
  email: string
  role: 'ADMIN' | 'STUDENT'
  emailVerified: boolean
  createdAt: string
  isBlocked?: boolean
  image?: string | null
}

type CourseRow = {
  id: string
  title: string
  slug: string
  category: string | null
}

const PAGE_SIZE = 10

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdating, setIsUpdating] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filterRole, setFilterRole] = useState<'ALL' | 'ADMIN' | 'STUDENT'>('ALL')
  const [page, setPage] = useState(1)

  const [confirmModal, setConfirmModal] = useState<{
    title: string
    message: string
    color: 'red' | 'amber' | 'emerald'
    label: string
    onConfirm: () => void
  } | null>(null)

  const [isCourseAccessModalOpen, setIsCourseAccessModalOpen] = useState(false)
  const [activeCourseAccessUserId, setActiveCourseAccessUserId] = useState<string | null>(null)
  const [activeUserName, setActiveUserName] = useState('')
  const [courseAccessCourses, setCourseAccessCourses] = useState<CourseRow[]>([])
  const [selectedCourseIds, setSelectedCourseIds] = useState<Set<string>>(new Set())
  const [isLoadingCourseAccess, setIsLoadingCourseAccess] = useState(false)
  const [isSavingCourseAccess, setIsSavingCourseAccess] = useState(false)
  // Snapshot of approved courses as loaded from the server. Save stays
  // disabled until this exists, and the server rejects the save if access
  // changed in the meantime — a failed/empty load can never wipe approvals.
  const [loadedApprovedCourseIds, setLoadedApprovedCourseIds] = useState<string[] | null>(null)
  const [courseAccessLoadError, setCourseAccessLoadError] = useState<string | null>(null)

  const router = useRouter()

  useEffect(() => {
    const init = async () => {
      try {
        const { data } = await getSessionShared()
        if (!data) {
          router.push('/login')
          return
        }
        if ((data.user as { role?: string })?.role !== 'ADMIN') {
          router.push('/dashboard')
          return
        }
        const res = await fetch('/api/admin/users?limit=500', { cache: 'no-store' })
        const result = await res.json()
        if (result.success) setUsers(result.users.filter((u: UserRow) => u.email !== 'asif@gmail.com'))
      } catch (e) {
        console.error(e)
      } finally {
        setIsLoading(false)
      }
    }
    void init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const filtered = useMemo(
    () =>
      users.filter((u) => {
        const query = search.toLowerCase()
        const matchSearch =
          !search || u.name?.toLowerCase().includes(query) || u.email.toLowerCase().includes(query)
        const matchRole = filterRole === 'ALL' || u.role === filterRole
        return matchSearch && matchRole
      }),
    [users, search, filterRole]
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pagedUsers = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const stats = useMemo(
    () => ({
      total: users.length,
      admins: users.filter((u) => u.role === 'ADMIN').length,
      students: users.filter((u) => u.role === 'STUDENT').length,
      blocked: users.filter((u) => u.isBlocked).length,
    }),
    [users]
  )

  const handleRoleChange = async (userId: string, role: 'ADMIN' | 'STUDENT') => {
    setIsUpdating(userId)
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role }),
      })
      const result = await res.json()
      if (!result.success) throw new Error(result.message)
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: result.user.role } : u)))
      toast.success(`Role updated to ${role}`)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed')
    } finally {
      setIsUpdating(null)
    }
  }

  const triggerAction = (userId: string, action: 'BLOCK' | 'UNBLOCK' | 'DELETE') => {
    const configs = {
      DELETE: {
        title: 'Delete user',
        message: 'This will permanently delete the user and all their data. This action cannot be undone.',
        color: 'red' as const,
        label: 'Yes, delete',
      },
      BLOCK: {
        title: 'Block user',
        message: "This user will be blocked and won't be able to log in or access any courses.",
        color: 'amber' as const,
        label: 'Yes, block',
      },
      UNBLOCK: {
        title: 'Unblock user',
        message: 'This user will regain access to their account.',
        color: 'emerald' as const,
        label: 'Yes, unblock',
      },
    }
    const cfg = configs[action]
    setConfirmModal({
      ...cfg,
      onConfirm: () => {
        setConfirmModal(null)
        handleAction(userId, action)
      },
    })
  }

  const handleAction = async (userId: string, action: 'BLOCK' | 'UNBLOCK' | 'DELETE') => {
    setIsUpdating(userId)
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action }),
      })
      const result = await res.json()
      if (!result.success) throw new Error(result.message)
      if (action === 'DELETE') setUsers((prev) => prev.filter((u) => u.id !== userId))
      else setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, isBlocked: action === 'BLOCK' } : u)))
      toast.success(`User ${action.toLowerCase()}ed`)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed')
    } finally {
      setIsUpdating(null)
    }
  }

  const openCourseAccessModal = async (userId: string, userName: string) => {
    setActiveCourseAccessUserId(userId)
    setActiveUserName(userName)
    setIsCourseAccessModalOpen(true)
    setIsLoadingCourseAccess(true)
    setCourseAccessCourses([])
    setSelectedCourseIds(new Set())
    setLoadedApprovedCourseIds(null)
    setCourseAccessLoadError(null)
    try {
      const res = await fetch(`/api/admin/users/course-access?userId=${userId}`, { cache: 'no-store' })
      const result = await res.json()
      if (!result.success) throw new Error(result.message)
      // Ignore a late response if the admin already opened another student.
      setActiveCourseAccessUserId((current) => {
        if (current === userId) {
          setCourseAccessCourses(result.courses ?? [])
          setSelectedCourseIds(new Set(result.approvedCourseIds ?? []))
          setLoadedApprovedCourseIds(result.approvedCourseIds ?? [])
        }
        return current
      })
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to load course access'
      setCourseAccessLoadError(message)
      toast.error(message)
    } finally {
      setIsLoadingCourseAccess(false)
    }
  }

  const closeCourseAccessModal = () => {
    setIsCourseAccessModalOpen(false)
    setActiveCourseAccessUserId(null)
    setActiveUserName('')
    setCourseAccessCourses([])
    setSelectedCourseIds(new Set())
    setLoadedApprovedCourseIds(null)
    setCourseAccessLoadError(null)
  }

  const saveCourseAccess = async () => {
    if (!activeCourseAccessUserId || loadedApprovedCourseIds === null) return
    setIsSavingCourseAccess(true)
    try {
      const res = await fetch('/api/admin/users/course-access', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: activeCourseAccessUserId,
          courseIds: Array.from(selectedCourseIds),
          expectedApprovedCourseIds: loadedApprovedCourseIds,
        }),
      })
      const result = await res.json()
      if (res.status === 409 && Array.isArray(result.approvedCourseIds)) {
        // Access changed since the list was loaded: refresh the snapshot and
        // let the admin review before saving again. Nothing was changed.
        setLoadedApprovedCourseIds(result.approvedCourseIds)
        setSelectedCourseIds(new Set(result.approvedCourseIds))
        toast.error(result.message || 'Course access changed. Review the refreshed list and save again.')
        return
      }
      if (!result.success) throw new Error(result.message)
      toast.success('Course access updated')
      closeCourseAccessModal()
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed')
    } finally {
      setIsSavingCourseAccess(false)
    }
  }

  const exportCsv = () => {
    const rows = [
      ['Name', 'Email', 'Role', 'Email verified', 'Blocked', 'Joined'],
      ...filtered.map((u) => [
        u.name || '',
        u.email,
        u.role,
        u.emailVerified ? 'Yes' : 'No',
        u.isBlocked ? 'Yes' : 'No',
        formatDate(u.createdAt),
      ]),
    ]
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `pecc-users-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast.success('CSV exported')
  }

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-40 rounded-3xl" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="card-surface flex items-center gap-4 p-5">
                <Skeleton className="h-12 w-12 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-6 w-14" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ))}
          </div>
          <SkeletonTable rows={7} cols={5} />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-5 sm:space-y-6">
        <PageHeader
          eyebrow="Admin panel"
          title="Students & users"
          description="Search the directory, manage roles, block accounts and grant per-course access."
          icon={<Users className="h-7 w-7" />}
          actions={
            <button type="button" onClick={exportCsv} className="btn-secondary !border-white/20 !bg-white/10 !text-white hover:!bg-white/20">
              <Download className="h-4 w-4" /> Export CSV
            </button>
          }
          stats={
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <Users className="h-3.5 w-3.5" /> {stats.total} total
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <GraduationCap className="h-3.5 w-3.5 text-brand-300" /> {stats.students} students
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <ShieldCheck className="h-3.5 w-3.5 text-violet-300" /> {stats.admins} admins
              </span>
            </>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="All users" value={stats.total} icon={<Users className="h-5 w-5" />} tone="brand" />
          <StatCard label="Students" value={stats.students} icon={<GraduationCap className="h-5 w-5" />} tone="violet" />
          <StatCard label="Administrators" value={stats.admins} icon={<ShieldCheck className="h-5 w-5" />} tone="emerald" />
          <StatCard label="Blocked accounts" value={stats.blocked} icon={<UserX className="h-5 w-5" />} tone="rose" />
        </div>

        <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Search by name or email…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="field !pl-10"
              aria-label="Search users"
            />
          </div>
          <div className="flex gap-2">
            {(['ALL', 'STUDENT', 'ADMIN'] as const).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => {
                  setFilterRole(role)
                  setPage(1)
                }}
                className={cn(
                  'flex-1 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:flex-none',
                  filterRole === role
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                {role === 'ALL' ? 'All' : role === 'STUDENT' ? 'Students' : 'Admins'}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="card-surface">
            <EmptyState
              icon={<Users className="h-7 w-7" />}
              title="No users found"
              description="Try a different search term or clear the role filter."
              action={
                <button type="button" onClick={() => { setSearch(''); setFilterRole('ALL') }} className="btn-secondary">
                  Clear filters
                </button>
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="card-surface hidden overflow-hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px]">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70">
                      {['User', 'Email', 'Role', 'Status', 'Joined', 'Actions'].map((h, i) => (
                        <th
                          key={h}
                          className={cn(
                            'px-5 py-3.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500',
                            i === 5 ? 'text-right' : 'text-left'
                          )}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {pagedUsers.map((user) => (
                      <tr
                        key={user.id}
                        className={cn('transition-colors hover:bg-slate-50/70', isUpdating === user.id && 'opacity-50')}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <Avatar src={user.image} name={user.name} size="sm" />
                            <span className="truncate text-sm font-semibold text-slate-900">{user.name || 'Unnamed'}</span>
                          </div>
                        </td>
                        <td className="max-w-[220px] truncate px-5 py-3.5 text-sm text-slate-500">{user.email}</td>
                        <td className="px-5 py-3.5">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold',
                              user.role === 'ADMIN' ? 'bg-violet-50 text-violet-700' : 'bg-brand-50 text-brand-700'
                            )}
                          >
                            {user.role === 'ADMIN' ? <ShieldCheck className="h-3 w-3" /> : <GraduationCap className="h-3 w-3" />}
                            {user.role}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex flex-col gap-1">
                            <span
                              className={cn(
                                'inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                                user.emailVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                              )}
                            >
                              {user.emailVerified ? <CheckCircle2 className="h-3 w-3" /> : <Mail className="h-3 w-3" />}
                              {user.emailVerified ? 'Verified' : 'Unverified'}
                            </span>
                            {user.isBlocked && (
                              <span className="inline-flex w-fit items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                                <Ban className="h-3 w-3" /> Blocked
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-400">{formatDate(user.createdAt)}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <IconButton
                              label={`Make ${user.role === 'ADMIN' ? 'student' : 'admin'}`}
                              onClick={() => handleRoleChange(user.id, user.role === 'ADMIN' ? 'STUDENT' : 'ADMIN')}
                              disabled={isUpdating === user.id}
                              tone="violet"
                            >
                              <UserCog className="h-4 w-4" />
                            </IconButton>
                            <IconButton label="Course access" onClick={() => openCourseAccessModal(user.id, user.name || user.email)} tone="brand">
                              <BookOpen className="h-4 w-4" />
                            </IconButton>
                            <IconButton
                              label={user.isBlocked ? 'Unblock' : 'Block'}
                              onClick={() => triggerAction(user.id, user.isBlocked ? 'UNBLOCK' : 'BLOCK')}
                              disabled={isUpdating === user.id}
                              tone={user.isBlocked ? 'emerald' : 'amber'}
                            >
                              {user.isBlocked ? <CheckCircle2 className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
                            </IconButton>
                            <IconButton
                              label="Delete"
                              onClick={() => triggerAction(user.id, 'DELETE')}
                              disabled={isUpdating === user.id}
                              tone="rose"
                            >
                              <Trash2 className="h-4 w-4" />
                            </IconButton>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[11px] text-slate-400">
                  Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} users
                </p>
                <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
              </div>
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 md:hidden">
              {pagedUsers.map((user) => (
                <div key={user.id} className={cn('card-surface p-4', isUpdating === user.id && 'opacity-50')}>
                  <div className="flex items-start gap-3">
                    <Avatar src={user.image} name={user.name} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900">{user.name || 'Unnamed'}</p>
                      <p className="truncate text-xs text-slate-400">{user.email}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold',
                            user.role === 'ADMIN' ? 'bg-violet-50 text-violet-700' : 'bg-brand-50 text-brand-700'
                          )}
                        >
                          {user.role}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                            user.emailVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          )}
                        >
                          {user.emailVerified ? 'Verified' : 'Unverified'}
                        </span>
                        {user.isBlocked && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                            Blocked
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-[11px] text-slate-400">Joined {formatDate(user.createdAt)}</span>
                    <div className="flex gap-1.5">
                      <IconButton label="Role" onClick={() => handleRoleChange(user.id, user.role === 'ADMIN' ? 'STUDENT' : 'ADMIN')} tone="violet">
                        <UserCog className="h-4 w-4" />
                      </IconButton>
                      <IconButton label="Course access" onClick={() => openCourseAccessModal(user.id, user.name || user.email)} tone="brand">
                        <BookOpen className="h-4 w-4" />
                      </IconButton>
                      <IconButton
                        label={user.isBlocked ? 'Unblock' : 'Block'}
                        onClick={() => triggerAction(user.id, user.isBlocked ? 'UNBLOCK' : 'BLOCK')}
                        tone={user.isBlocked ? 'emerald' : 'amber'}
                      >
                        {user.isBlocked ? <CheckCircle2 className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
                      </IconButton>
                      <IconButton label="Delete" onClick={() => triggerAction(user.id, 'DELETE')} tone="rose">
                        <Trash2 className="h-4 w-4" />
                      </IconButton>
                    </div>
                  </div>
                </div>
              ))}
              <div className="pt-1">
                <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmModal
        isOpen={!!confirmModal}
        title={confirmModal?.title || ''}
        message={confirmModal?.message || ''}
        confirmLabel={confirmModal?.label || 'Confirm'}
        confirmColor={confirmModal?.color || 'red'}
        isLoading={!!isUpdating}
        onConfirm={confirmModal?.onConfirm || (() => {})}
        onCancel={() => setConfirmModal(null)}
      />

      {isCourseAccessModalOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeCourseAccessModal()
          }}
        >
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm animate-fade-in" aria-hidden="true" />
          <div className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl animate-scale-in">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <BookOpen className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Course access</h2>
                  <p className="mt-0.5 text-xs text-slate-400">{activeUserName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCourseAccessModal}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm transition hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {isLoadingCourseAccess ? (
                <div className="space-y-2.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 rounded-xl" />
                  ))}
                </div>
              ) : courseAccessLoadError ? (
                <EmptyState
                  icon={<BookOpen className="h-7 w-7" />}
                  title="Could not load course access"
                  description={`${courseAccessLoadError} Saving is disabled so existing approvals cannot be changed by mistake. Close and reopen to retry.`}
                />
              ) : courseAccessCourses.length === 0 ? (
                <EmptyState
                  icon={<BookOpen className="h-7 w-7" />}
                  title="No courses available"
                  description="Create a course first, then you can grant access here."
                />
              ) : (
                <>
                  <p className="mb-3 text-xs text-slate-400">
                    {selectedCourseIds.size} of {courseAccessCourses.length} courses selected
                  </p>
                  <div className="space-y-2">
                    {courseAccessCourses.map((course) => {
                      const checked = selectedCourseIds.has(course.id)
                      return (
                        <label
                          key={course.id}
                          className={cn(
                            'flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition',
                            checked ? 'border-brand-300 bg-brand-50' : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'
                          )}
                        >
                          <span
                            className={cn(
                              'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition',
                              checked ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300'
                            )}
                          >
                            {checked && <CheckCircle2 className="h-3.5 w-3.5" />}
                          </span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedCourseIds((prev) => {
                                const next = new Set(prev)
                                next.has(course.id) ? next.delete(course.id) : next.add(course.id)
                                return next
                              })
                            }
                            className="sr-only"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-slate-900">{course.title}</span>
                            {course.category && <span className="block text-xs text-slate-400">{course.category}</span>}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="flex gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
              <button type="button" onClick={closeCourseAccessModal} disabled={isSavingCourseAccess} className="btn-secondary flex-1">
                Cancel
              </button>
              <button
                type="button"
                onClick={saveCourseAccess}
                disabled={isSavingCourseAccess || isLoadingCourseAccess || loadedApprovedCourseIds === null}
                className="btn-primary flex-1"
              >
                {isSavingCourseAccess ? 'Saving…' : 'Save access'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}

const TONES = {
  brand: 'hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600',
  violet: 'hover:border-violet-200 hover:bg-violet-50 hover:text-violet-600',
  amber: 'hover:border-amber-200 hover:bg-amber-50 hover:text-amber-600',
  emerald: 'hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-600',
  rose: 'hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600',
}

function IconButton({
  label,
  onClick,
  disabled,
  tone,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  tone: keyof typeof TONES
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        'flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition disabled:opacity-40',
        TONES[tone]
      )}
    >
      {children}
    </button>
  )
}
