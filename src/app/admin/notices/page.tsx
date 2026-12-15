'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { getSessionShared } from '@/lib/sessionClient'
import DashboardLayout from '@/components/layout/DashboardLayout'
import toast from 'react-hot-toast'
import ConfirmModal from '@/components/ui/ConfirmModal'
import PageHeader from '@/components/ui/PageHeader'
import StatCard from '@/components/ui/StatCard'
import SmartImage from '@/components/ui/SmartImage'
import EmptyState from '@/components/ui/EmptyState'
import { Skeleton, SkeletonList } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import {
  AlertTriangle,
  BookOpen,
  Globe2,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
  UploadCloud,
  UserRound,
  X,
} from 'lucide-react'

interface Notice {
  id: string
  title: string
  content: string
  image?: string | null
  priority: string
  createdAt: string
  author: { id: string; name: string | null; email: string }
  course: { id: string; title: string; slug: string } | null
}

const PRIORITY_META: Record<string, { label: string; color: string; dot: string; border: string; icon: React.ComponentType<{ className?: string }> }> = {
  low: { label: 'Low', color: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', border: 'border-l-slate-300', icon: Megaphone },
  normal: { label: 'Normal', color: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500', border: 'border-l-blue-400', icon: Megaphone },
  high: { label: 'High', color: 'bg-orange-50 text-orange-700', dot: 'bg-orange-500', border: 'border-l-orange-400', icon: AlertTriangle },
  urgent: { label: 'Urgent', color: 'bg-rose-50 text-rose-700', dot: 'bg-rose-500', border: 'border-l-rose-500', icon: AlertTriangle },
}

const EMPTY_FORM = { title: '', content: '', priority: 'normal', courseId: '', image: '' }

function fmt(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function AdminNoticesPage() {
  const [notices, setNotices] = useState<Notice[]>([])
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Notice | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [filterPriority, setFilterPriority] = useState('')
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string | null }>({ isOpen: false, id: null })
  const router = useRouter()

  const set = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }))

  const handleImageUpload = async (file: File) => {
    setIsUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload/thumbnail', { method: 'POST', body: fd })
      const data = await res.json()
      if (res.ok && data.imageUrl) {
        set('image', data.imageUrl)
        toast.success('Image uploaded')
      } else {
        toast.error(data.error || 'Upload failed')
      }
    } catch {
      toast.error('Failed to upload image')
    } finally {
      setIsUploading(false)
    }
  }

  const loadNotices = async () => {
    const res = await fetch('/api/admin/notices')
    const d = await res.json()
    if (d.success) setNotices(d.notices)
  }

  const loadCourses = async () => {
    const res = await fetch('/api/admin/courses')
    if (res.ok) setCourses(await res.json())
  }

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
        await Promise.all([loadNotices(), loadCourses()])
      } catch (e) {
        console.error(e)
      } finally {
        setIsLoading(false)
      }
    }
    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const body: Record<string, unknown> = { ...form, courseId: form.courseId || null, image: form.image || null }
      if (editing) body.id = editing.id
      const res = await fetch('/api/admin/notices', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const d = await res.json()
      if (!d.success) throw new Error(d.error)
      toast.success(editing ? 'Notice updated' : 'Notice created')
      closeModal()
      await loadNotices()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (id: string) => setDeleteModal({ isOpen: true, id })

  const confirmDelete = async () => {
    if (!deleteModal.id) return
    try {
      const res = await fetch(`/api/admin/notices?id=${deleteModal.id}`, { method: 'DELETE' })
      const d = await res.json()
      if (!d.success) throw new Error(d.error)
      toast.success('Notice deleted')
      setNotices((prev) => prev.filter((n) => n.id !== deleteModal.id))
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed')
    }
    setDeleteModal({ isOpen: false, id: null })
  }

  const openEdit = (notice: Notice) => {
    setEditing(notice)
    setForm({
      title: notice.title,
      content: notice.content,
      priority: notice.priority,
      courseId: notice.course?.id || '',
      image: notice.image || '',
    })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditing(null)
    setForm(EMPTY_FORM)
  }

  const filtered = filterPriority ? notices.filter((n) => n.priority === filterPriority) : notices
  const stats = useMemo(
    () => ({
      total: notices.length,
      urgent: notices.filter((n) => n.priority === 'urgent' || n.priority === 'high').length,
      courseSpecific: notices.filter((n) => n.course).length,
    }),
    [notices]
  )

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-40 rounded-3xl" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="card-surface flex items-center gap-4 p-5">
                <Skeleton className="h-12 w-12 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-6 w-14" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ))}
          </div>
          <div className="card-surface p-5">
            <SkeletonList rows={4} />
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-5 sm:space-y-6">
        <PageHeader
          eyebrow="Admin panel"
          title="Notices"
          description="Publish announcements to all students or target a specific course."
          icon={<Megaphone className="h-7 w-7" />}
          actions={
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:bg-brand-50"
            >
              <Plus className="h-4 w-4" /> New notice
            </button>
          }
          stats={
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <Megaphone className="h-3.5 w-3.5" /> {stats.total} notices
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-300" /> {stats.urgent} high priority
              </span>
            </>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total notices" value={stats.total} icon={<Megaphone className="h-5 w-5" />} tone="brand" />
          <StatCard label="High & urgent" value={stats.urgent} icon={<AlertTriangle className="h-5 w-5" />} tone="amber" />
          <StatCard label="Course-specific" value={stats.courseSpecific} icon={<BookOpen className="h-5 w-5" />} tone="violet" />
        </div>

        <div className="card-surface flex flex-wrap gap-1.5 p-4">
          {[
            { v: '', l: 'All priorities' },
            { v: 'urgent', l: 'Urgent' },
            { v: 'high', l: 'High' },
            { v: 'normal', l: 'Normal' },
            { v: 'low', l: 'Low' },
          ].map((opt) => (
            <button
              key={opt.v}
              type="button"
              onClick={() => setFilterPriority(opt.v)}
              className={cn(
                'rounded-xl px-3.5 py-2 text-xs font-bold transition',
                filterPriority === opt.v ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {opt.l}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="card-surface">
            <EmptyState
              icon={<Megaphone className="h-7 w-7" />}
              title="No notices yet"
              description="Create an announcement to keep students informed about classes, exams and course updates."
              action={
                <button type="button" onClick={() => setShowModal(true)} className="btn-primary">
                  <Plus className="h-4 w-4" /> Create notice
                </button>
              }
            />
          </div>
        ) : (
          <div className="space-y-3.5">
            {filtered.map((notice) => {
              const meta = PRIORITY_META[notice.priority] || PRIORITY_META.normal
              const Icon = meta.icon
              return (
                <article
                  key={notice.id}
                  className={cn(
                    'group card-surface border-l-4 p-5 transition hover:-translate-y-0.5 hover:shadow-card',
                    meta.border
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-500">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex flex-wrap items-center gap-1.5">
                          <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold', meta.color)}>
                            <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} /> {meta.label}
                          </span>
                          {notice.course ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-[10px] font-semibold text-violet-700">
                              <BookOpen className="h-3 w-3" /> {notice.course.title}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-500">
                              <Globe2 className="h-3 w-3" /> All students
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">{notice.title}</h3>
                        <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap text-xs leading-relaxed text-slate-500">{notice.content}</p>
                        <p className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1"><UserRound className="h-3 w-3" /> {notice.author.name || notice.author.email}</span>
                          <span>·</span>
                          <span>{fmt(notice.createdAt)}</span>
                        </p>
                        {notice.image && (
                          <div className="relative mt-3 h-44 overflow-hidden rounded-xl border border-slate-100">
                            <SmartImage src={notice.image} alt="Notice attachment" sizes="(max-width: 768px) 100vw, 640px" />
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(notice)}
                        title="Edit"
                        aria-label="Edit notice"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(notice.id)}
                        title="Delete"
                        aria-label="Delete notice"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {showModal && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal()
          }}
        >
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm animate-fade-in" aria-hidden="true" />
          <div className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl animate-scale-in">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Megaphone className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{editing ? 'Edit notice' : 'New notice'}</h2>
                  <p className="mt-0.5 text-xs text-slate-400">{editing ? 'Update the announcement' : 'Create an announcement for students'}</p>
                </div>
              </div>
              <button type="button" onClick={closeModal} className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm transition hover:bg-slate-100" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto">
              <div className="space-y-4 p-5">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">Title *</label>
                  <input type="text" required value={form.title} onChange={(e) => set('title', e.target.value)} className="field" placeholder="e.g., Exam schedule update" />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">Content *</label>
                  <textarea rows={4} required value={form.content} onChange={(e) => set('content', e.target.value)} className="field resize-none" placeholder="Notice details…" />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">Priority</label>
                    <select value={form.priority} onChange={(e) => set('priority', e.target.value)} className="field">
                      <option value="low">Low</option>
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">Target course</label>
                    <select value={form.courseId} onChange={(e) => set('courseId', e.target.value)} className="field">
                      <option value="">All students</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>{c.title}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">Attachment image <span className="font-normal text-slate-400">(optional)</span></label>
                  {form.image && (
                    <div className="relative mb-3 h-40 overflow-hidden rounded-xl border border-slate-200">
                      <SmartImage src={form.image} alt="Notice attachment preview" sizes="512px" />
                      <button type="button" onClick={() => set('image', '')} className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-slate-950/60 text-white" aria-label="Remove image">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                  <label className={cn('flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-4 transition', isUploading ? 'border-brand-300 bg-brand-50' : 'border-slate-200 hover:border-brand-300 hover:bg-brand-50/40')}>
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                      className="hidden"
                      disabled={isUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) handleImageUpload(file)
                        e.target.value = ''
                      }}
                    />
                    {isUploading ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-500/30 border-t-brand-600" />
                        <span className="text-sm font-semibold text-brand-700">Uploading…</span>
                      </>
                    ) : (
                      <>
                        <UploadCloud className="h-5 w-5 text-slate-400" />
                        <span className="text-sm font-semibold text-slate-600">{form.image ? 'Change image' : 'Upload image'}</span>
                        <span className="text-xs text-slate-400">Max 5MB</span>
                      </>
                    )}
                  </label>
                </div>
              </div>

              <div className="flex gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
                <button type="button" onClick={closeModal} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1">
                  {saving ? 'Saving…' : editing ? 'Update notice' : 'Publish notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete notice"
        message="Are you sure you want to delete this notice? This action cannot be undone."
        confirmLabel="Delete"
        confirmColor="red"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteModal({ isOpen: false, id: null })}
      />
    </DashboardLayout>
  )
}
