'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { getSessionShared } from '@/lib/sessionClient'
import DashboardLayout from '@/components/layout/DashboardLayout'
import toast from 'react-hot-toast'
import ConfirmModal from '@/components/ui/ConfirmModal'
import PageHeader from '@/components/ui/PageHeader'
import StatCard from '@/components/ui/StatCard'
import Avatar from '@/components/ui/Avatar'
import EmptyState from '@/components/ui/EmptyState'
import { Skeleton, SkeletonTable } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import {
  CheckCircle2,
  ClipboardList,
  Clock3,
  Search,
  Trash2,
  UserRound,
  X,
  XCircle,
} from 'lucide-react'

interface Enrollment {
  id: string
  userId: string
  courseId: string
  enrolledAt: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVOKED'
  requestMessage: string | null
  responseMessage: string | null
  user: { id: string; name: string | null; email: string }
  course: { id: string; title: string; slug: string; category: string }
}

const STATUS_META = {
  PENDING: { label: 'Pending', color: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500', icon: Clock3 },
  APPROVED: { label: 'Approved', color: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500', icon: CheckCircle2 },
  REJECTED: { label: 'Rejected', color: 'bg-rose-50 text-rose-700', dot: 'bg-rose-500', icon: XCircle },
  REVOKED: { label: 'Revoked', color: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', icon: XCircle },
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function AdminEnrollmentsPage() {
  const [session, setSession] = useState<unknown>(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [search, setSearch] = useState('')
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [showModal, setShowModal] = useState<Enrollment | null>(null)
  const [modalAction, setModalAction] = useState<'approve' | 'reject' | 'revoke' | null>(null)
  const [responseText, setResponseText] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    async function init() {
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
        setSession(data)
      } catch (e) {
        console.error(e)
      } finally {
        setPageLoading(false)
      }
    }
    init()
  }, [router])

  useEffect(() => {
    if (!session) return
    async function load() {
      try {
        const res = await fetch('/api/admin/enrollments?limit=500', { cache: 'no-store' })
        if (!res.ok) throw new Error('Failed')
        setEnrollments(await res.json())
      } catch {
        toast.error('Failed to load enrollments')
      }
    }
    load()
  }, [session])

  const filtered = useMemo(() => {
    let list = enrollments
    if (statusFilter) list = list.filter((e) => e.status === statusFilter)
    if (search) {
      const s = search.toLowerCase()
      list = list.filter(
        (e) =>
          e.user.name?.toLowerCase().includes(s) ||
          e.user.email.toLowerCase().includes(s) ||
          e.course.title.toLowerCase().includes(s)
      )
    }
    return list
  }, [enrollments, search, statusFilter])

  const stats = useMemo(
    () => ({
      total: enrollments.length,
      pending: enrollments.filter((e) => e.status === 'PENDING').length,
      approved: enrollments.filter((e) => e.status === 'APPROVED').length,
      rejected: enrollments.filter((e) => e.status === 'REJECTED').length,
    }),
    [enrollments]
  )

  const handleProcess = async () => {
    if (!showModal || !modalAction) return
    setProcessingId(showModal.id)
    try {
      const res = await fetch('/api/admin/enrollments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enrollmentId: showModal.id,
          status: modalAction === 'approve' ? 'APPROVED' : modalAction === 'revoke' ? 'REVOKED' : 'REJECTED',
          responseMessage: responseText || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      toast.success(data.message)
      setEnrollments((prev) =>
        prev.map((e) =>
          e.id === showModal.id
            ? {
                ...e,
                status: (modalAction === 'approve' ? 'APPROVED' : modalAction === 'revoke' ? 'REVOKED' : 'REJECTED') as Enrollment['status'],
                responseMessage: responseText,
              }
            : e
        )
      )
      setShowModal(null)
      setModalAction(null)
      setResponseText('')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed')
    } finally {
      setProcessingId(null)
    }
  }

  const handleDelete = async (id: string) => {
    setDeleteConfirm(null)
    try {
      const res = await fetch(`/api/admin/enrollments?id=${id}`, { method: 'DELETE' })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      if (d.revoked && d.enrollment) {
        // Approved records are revoked, not destroyed — keep the row visible.
        setEnrollments((prev) => prev.map((e) => (e.id === id ? { ...e, status: 'REVOKED' as const } : e)))
        toast.success('Course access revoked')
      } else {
        setEnrollments((prev) => prev.filter((e) => e.id !== id))
        toast.success('Enrollment deleted')
      }
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed')
    }
  }

  if (pageLoading) {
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
          title="Enrollments"
          description="Review, approve or reject student enrollment requests and keep course access accurate."
          icon={<ClipboardList className="h-7 w-7" />}
          actions={
            stats.pending > 0 ? (
              <button
                type="button"
                onClick={() => setStatusFilter('PENDING')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-amber-950 shadow-sm transition hover:-translate-y-0.5 hover:bg-amber-300"
              >
                <Clock3 className="h-4 w-4" /> {stats.pending} pending review
              </button>
            ) : undefined
          }
          stats={
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <ClipboardList className="h-3.5 w-3.5" /> {stats.total} total
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" /> {stats.approved} approved
              </span>
            </>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="All requests" value={stats.total} icon={<ClipboardList className="h-5 w-5" />} tone="brand" />
          <StatCard label="Pending" value={stats.pending} icon={<Clock3 className="h-5 w-5" />} tone="amber" />
          <StatCard label="Approved" value={stats.approved} icon={<CheckCircle2 className="h-5 w-5" />} tone="emerald" />
          <StatCard label="Rejected" value={stats.rejected} icon={<XCircle className="h-5 w-5" />} tone="rose" />
        </div>

        <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Search student or course…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="field !pl-10"
              aria-label="Search enrollments"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { v: '', l: 'All' },
              { v: 'PENDING', l: 'Pending' },
              { v: 'APPROVED', l: 'Approved' },
              { v: 'REJECTED', l: 'Rejected' },
              { v: 'REVOKED', l: 'Revoked' },
            ].map((opt) => (
              <button
                key={opt.v}
                type="button"
                onClick={() => setStatusFilter(opt.v)}
                className={cn(
                  'flex-1 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:flex-none',
                  statusFilter === opt.v ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                {opt.l}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="card-surface">
            <EmptyState
              icon={<ClipboardList className="h-7 w-7" />}
              title="No enrollments found"
              description="Try adjusting the status filter or search term."
            />
          </div>
        ) : (
          <>
            <div className="card-surface hidden overflow-hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px]">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70">
                      {['Student', 'Course', 'Requested', 'Status', 'Message', 'Actions'].map((h, i) => (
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
                    {filtered.map((e) => {
                      const meta = STATUS_META[e.status]
                      const StatusIcon = meta.icon
                      return (
                        <tr key={e.id} className="transition-colors hover:bg-slate-50/70">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <Avatar name={e.user.name} size="sm" />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-900">{e.user.name || 'Unknown'}</p>
                                <p className="max-w-[160px] truncate text-[11px] text-slate-400">{e.user.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="line-clamp-1 text-sm font-semibold text-slate-900">{e.course.title}</p>
                            <p className="text-[11px] text-slate-400">{e.course.category}</p>
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-400">{fmt(e.enrolledAt)}</td>
                          <td className="px-5 py-3.5">
                            <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold', meta.color)}>
                              <StatusIcon className="h-3 w-3" /> {meta.label}
                            </span>
                          </td>
                          <td className="max-w-[170px] px-5 py-3.5">
                            {e.requestMessage && <p className="truncate text-[11px] italic text-slate-500">&ldquo;{e.requestMessage}&rdquo;</p>}
                            {e.responseMessage && <p className="mt-0.5 truncate text-[11px] text-brand-600">↳ {e.responseMessage}</p>}
                            {!e.requestMessage && !e.responseMessage && <span className="text-[11px] text-slate-300">—</span>}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-1.5">
                              {e.status !== 'APPROVED' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowModal(e)
                                      setModalAction('approve')
                                      setResponseText('')
                                    }}
                                    disabled={processingId === e.id}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (e.status === 'PENDING') {
                                        setShowModal(e)
                                        setModalAction('reject')
                                        setResponseText('')
                                      } else {
                                        setDeleteConfirm(e.id)
                                      }
                                    }}
                                    disabled={processingId === e.id}
                                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-rose-700 disabled:opacity-50"
                                  >
                                    <XCircle className="h-3.5 w-3.5" /> {e.status === 'PENDING' ? 'Reject' : 'Delete'}
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setDeleteConfirm(e.id)}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                                  title="Revoke access"
                                  aria-label="Revoke enrollment access"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-[11px] text-slate-400">
                Showing {filtered.length} of {enrollments.length} enrollments
              </div>
            </div>

            <div className="space-y-3 md:hidden">
              {filtered.map((e) => {
                const meta = STATUS_META[e.status]
                const StatusIcon = meta.icon
                return (
                  <div key={e.id} className="card-surface p-4">
                    <div className="flex items-start gap-3">
                      <Avatar name={e.user.name} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">{e.user.name || 'Unknown'}</p>
                        <p className="truncate text-xs text-slate-400">{e.user.email}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold', meta.color)}>
                            <StatusIcon className="h-3 w-3" /> {meta.label}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">{e.course.title}</span>
                        </div>
                      </div>
                      <span className="shrink-0 text-[10px] text-slate-400">{fmt(e.enrolledAt)}</span>
                    </div>
                    {e.requestMessage && (
                      <p className="mt-3 rounded-lg bg-slate-50 p-2.5 text-[11px] italic text-slate-500">&ldquo;{e.requestMessage}&rdquo;</p>
                    )}
                    <div className="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-3">
                      {e.status !== 'APPROVED' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setShowModal(e)
                              setModalAction('approve')
                              setResponseText('')
                            }}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (e.status === 'PENDING') {
                                setShowModal(e)
                                setModalAction('reject')
                                setResponseText('')
                              } else {
                                setDeleteConfirm(e.id)
                              }
                            }}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white"
                          >
                            <XCircle className="h-3.5 w-3.5" /> {e.status === 'PENDING' ? 'Reject' : 'Delete'}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(e.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Revoke access
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      {showModal && modalAction && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setShowModal(null)
              setModalAction(null)
            }
          }}
        >
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm animate-fade-in" aria-hidden="true" />
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl animate-scale-in">
            <div className={cn('flex items-start justify-between gap-3 border-b border-white/10 p-5 text-white', modalAction === 'approve' ? 'bg-emerald-700' : 'bg-rose-700')}>
              <div>
                <h3 className="flex items-center gap-2 text-base font-bold">
                  {modalAction === 'approve' ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                  {modalAction === 'approve' ? 'Approve enrollment' : modalAction === 'revoke' ? 'Revoke access' : 'Reject enrollment'}
                </h3>
                <p className="mt-1 text-xs text-white/70">{showModal.user.name || showModal.user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowModal(null)
                  setModalAction(null)
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 transition hover:bg-white/20"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="space-y-2 rounded-xl bg-slate-50 p-3.5 text-sm">
                <p className="text-slate-600">
                  <span className="font-semibold text-slate-800">Course:</span> {showModal.course.title}
                </p>
                {showModal.requestMessage && (
                  <div className="border-t border-slate-200 pt-2">
                    <p className="mb-1 text-[11px] text-slate-400">Student&apos;s message</p>
                    <p className="italic text-slate-700">&ldquo;{showModal.requestMessage}&rdquo;</p>
                  </div>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Response message <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  className="field resize-none"
                  placeholder={modalAction === 'approve' ? 'Welcome to the course!' : 'Reason for rejection…'}
                />
              </div>
            </div>

            <div className="flex gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
              <button
                type="button"
                onClick={() => {
                  setShowModal(null)
                  setModalAction(null)
                }}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleProcess}
                disabled={processingId === showModal.id}
                className={cn(
                  'flex-1 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition disabled:opacity-50',
                  modalAction === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                )}
              >
                {processingId === showModal.id ? 'Processing…' : modalAction === 'approve' ? 'Yes, approve' : 'Yes, reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!deleteConfirm}
        title="Remove enrollment"
        message="If this student is approved, their access will be revoked (the record is kept and can be re-approved). Other records are deleted."
        confirmLabel="Remove"
        confirmColor="red"
        onConfirm={() => deleteConfirm && handleDelete(deleteConfirm)}
        onCancel={() => setDeleteConfirm(null)}
      />
    </DashboardLayout>
  )
}
