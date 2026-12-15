'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { getSessionShared } from '@/lib/sessionClient'
import DashboardLayout from '@/components/layout/DashboardLayout'
import ConfirmModal from '@/components/ui/ConfirmModal'
import PageHeader from '@/components/ui/PageHeader'
import StatCard from '@/components/ui/StatCard'
import SmartImage from '@/components/ui/SmartImage'
import EmptyState from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import {
  BookOpen,
  Clock3,
  Eye,
  EyeOff,
  CheckCircle2,
  FileText,
  Film,
  Pencil,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  Users,
  X,
} from 'lucide-react'

type CourseCategory = 'DIPLOMA' | 'DUET_TECH' | 'DUET_NON_TECH' | 'SSC_9_10' | 'POLYTECHNIC_ADMISSION' | 'REFERRED_BATCH'

interface Course {
  id: string
  title: string
  slug: string
  description?: string
  thumbnail?: string
  price: number
  isPublished: boolean
  category: CourseCategory
  semester?: number
  duration?: string
  requirements?: string[]
  createdAt: string
  instructor: { id: string; name?: string; email: string }
  _count: { enrollments: number; videos: number }
}

const CATEGORY_META: Record<CourseCategory, { label: string; color: string }> = {
  DIPLOMA: { label: 'Diploma', color: 'bg-blue-50 text-blue-700' },
  DUET_TECH: { label: 'DUET Tech', color: 'bg-violet-50 text-violet-700' },
  DUET_NON_TECH: { label: 'DUET Non-Tech', color: 'bg-pink-50 text-pink-700' },
  SSC_9_10: { label: 'SSC 9-10', color: 'bg-emerald-50 text-emerald-700' },
  POLYTECHNIC_ADMISSION: { label: 'Polytechnic', color: 'bg-orange-50 text-orange-700' },
  REFERRED_BATCH: { label: 'Referred Batch', color: 'bg-amber-50 text-amber-700' },
}

const EMPTY_FORM = {
  title: '',
  slug: '',
  description: '',
  thumbnail: '',
  price: 0,
  category: 'DIPLOMA' as CourseCategory,
  semester: '',
  duration: '',
  requirements: '',
  isPublished: false,
}

const inputCls = 'field'
const labelCls = 'mb-1.5 block text-xs font-bold text-slate-700'

export default function AdminCoursesPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [courses, setCourses] = useState<Course[]>([])
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState<string>('ALL')
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'published' | 'draft'>('ALL')
  const [showModal, setShowModal] = useState(false)
  const [editingCourse, setEditingCourse] = useState<Course | null>(null)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [isToggling, setIsToggling] = useState<string | null>(null)
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string | null }>({ isOpen: false, id: null })
  const router = useRouter()

  const handleThumbnailUpload = async (file: File) => {
    setIsUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload/thumbnail', { method: 'POST', body: fd })
      const data = await res.json()
      if (res.ok && data.imageUrl) {
        set('thumbnail', data.imageUrl)
        toast.success('Thumbnail uploaded')
      } else {
        toast.error(data.error || 'Upload failed')
      }
    } catch {
      toast.error('Failed to upload thumbnail')
    } finally {
      setIsUploading(false)
    }
  }

  const loadCourses = async () => {
    const res = await fetch('/api/admin/courses')
    if (res.ok) setCourses(await res.json())
  }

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
        await loadCourses()
      } catch (e) {
        console.error(e)
      } finally {
        setIsLoading(false)
      }
    }
    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const filtered = useMemo(
    () =>
      courses.filter((c) => {
        const s = search.toLowerCase()
        const matchSearch = !search || c.title.toLowerCase().includes(s) || c.slug.includes(s)
        const matchCat = filterCategory === 'ALL' || c.category === filterCategory
        const matchStatus = filterStatus === 'ALL' || (filterStatus === 'published' ? c.isPublished : !c.isPublished)
        return matchSearch && matchCat && matchStatus
      }),
    [courses, search, filterCategory, filterStatus]
  )

  const stats = useMemo(
    () => ({
      total: courses.length,
      published: courses.filter((c) => c.isPublished).length,
      draft: courses.filter((c) => !c.isPublished).length,
      students: courses.reduce((a, c) => a + (c._count?.enrollments || 0), 0),
    }),
    [courses]
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const url = editingCourse ? `/api/admin/courses/${editingCourse.id}` : '/api/admin/courses'
      const body = {
        ...formData,
        semester: formData.semester ? parseInt(formData.semester) : null,
        requirements: formData.requirements.split('\n').filter((r) => r.trim()),
      }
      const res = await fetch(url, {
        method: editingCourse ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) {
        await loadCourses()
        closeModal()
        toast.success(editingCourse ? 'Course updated' : 'Course created')
      } else {
        const err = await res.json()
        toast.error(err.error || 'Failed')
      }
    } catch {
      toast.error('Failed to save')
    } finally {
      setIsSubmitting(false)
    }
  }

  const togglePublish = async (course: Course) => {
    setIsToggling(course.id)
    try {
      const res = await fetch(`/api/admin/courses/${course.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: !course.isPublished }),
      })
      if (!res.ok) throw new Error('Failed')
      setCourses((prev) => prev.map((c) => (c.id === course.id ? { ...c, isPublished: !c.isPublished } : c)))
      toast.success(course.isPublished ? 'Course unpublished' : 'Course published')
    } catch {
      toast.error('Failed to update status')
    } finally {
      setIsToggling(null)
    }
  }

  const handleDelete = (id: string) => setDeleteModal({ isOpen: true, id })

  const confirmDelete = async () => {
    if (!deleteModal.id) return
    const res = await fetch(`/api/admin/courses/${deleteModal.id}`, { method: 'DELETE' })
    if (res.ok) {
      await loadCourses()
      toast.success('Course deleted')
    } else toast.error('Failed to delete')
    setDeleteModal({ isOpen: false, id: null })
  }

  const openEdit = (course: Course) => {
    setEditingCourse(course)
    setFormData({
      title: course.title,
      slug: course.slug,
      description: course.description || '',
      thumbnail: course.thumbnail || '',
      price: course.price,
      category: course.category,
      semester: course.semester?.toString() || '',
      duration: course.duration || '',
      requirements: course.requirements?.join('\n') || '',
      isPublished: course.isPublished,
    })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingCourse(null)
    setFormData(EMPTY_FORM)
  }
  const set = (k: string, v: unknown) => setFormData((p) => ({ ...p, [k]: v }))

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
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card-surface overflow-hidden">
                <Skeleton className="h-44 rounded-none" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-9 w-full rounded-xl" />
                </div>
              </div>
            ))}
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
          title="Manage courses"
          description="Create and edit courses, upload thumbnails and publish content to students."
          icon={<BookOpen className="h-7 w-7" />}
          actions={
            <button type="button" onClick={() => setShowModal(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:bg-brand-50">
              <Plus className="h-4 w-4" /> New course
            </button>
          }
          stats={
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <BookOpen className="h-3.5 w-3.5" /> {stats.total} total
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" /> {stats.published} published
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <FileText className="h-3.5 w-3.5 text-amber-300" /> {stats.draft} draft
              </span>
            </>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total courses" value={stats.total} icon={<BookOpen className="h-5 w-5" />} tone="brand" />
          <StatCard label="Published" value={stats.published} icon={<CheckCircle2 className="h-5 w-5" />} tone="emerald" />
          <StatCard label="Drafts" value={stats.draft} icon={<FileText className="h-5 w-5" />} tone="amber" />
          <StatCard label="Total enrollments" value={stats.students} icon={<Users className="h-5 w-5" />} tone="violet" />
        </div>

        <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Search courses…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="field !pl-10"
              aria-label="Search courses"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="field sm:w-44"
              aria-label="Filter category"
            >
              <option value="ALL">All categories</option>
              {Object.entries(CATEGORY_META).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
            <div className="flex gap-1.5">
              {(['ALL', 'published', 'draft'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFilterStatus(s)}
                  className={cn(
                    'flex-1 rounded-xl px-3 py-2 text-xs font-bold transition sm:flex-none',
                    filterStatus === s ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  )}
                >
                  {s === 'ALL' ? 'All' : s === 'published' ? 'Published' : 'Draft'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="card-surface">
            <EmptyState
              icon={<BookOpen className="h-7 w-7" />}
              title="No courses found"
              description="Create your first course, or try a different search and filter."
              action={
                <button type="button" onClick={() => setShowModal(true)} className="btn-primary">
                  <Plus className="h-4 w-4" /> Create course
                </button>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((course) => {
              const meta = CATEGORY_META[course.category]
              return (
                <div key={course.id} className="group card-surface flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-card">
                  <div className="relative h-44 overflow-hidden bg-slate-100">
                    <SmartImage src={course.thumbnail} alt={course.title} sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw" className="transition-transform duration-500 group-hover:scale-[1.04]" />
                    <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
                      <div className="flex flex-wrap gap-1.5">
                        <span className={cn('rounded-full px-2.5 py-1 text-[10px] font-bold', meta.color)}>{meta.label}</span>
                        <span className={cn('rounded-full px-2.5 py-1 text-[10px] font-bold', course.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600')}>
                          {course.isPublished ? 'Live' : 'Draft'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePublish(course)}
                        disabled={isToggling === course.id}
                        title={course.isPublished ? 'Unpublish' : 'Publish'}
                        className={cn(
                          'flex h-8 w-8 items-center justify-center rounded-lg border border-white/40 bg-white/90 text-slate-600 shadow-sm backdrop-blur-sm transition hover:bg-white disabled:opacity-50',
                          course.isPublished ? 'hover:text-amber-600' : 'hover:text-emerald-600'
                        )}
                      >
                        {course.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/60 to-transparent" />
                    <div className="absolute bottom-3 left-3 flex items-center gap-3 text-[11px] font-semibold text-white/90">
                      <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {course._count.enrollments}</span>
                      <span className="inline-flex items-center gap-1"><Film className="h-3.5 w-3.5" /> {course._count.videos}</span>
                      {course.duration && <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" /> {course.duration}</span>}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-brand-700">{course.title}</h3>
                    {course.description && <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">{course.description}</p>}

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                      <span className="text-lg font-extrabold text-brand-600">{course.price === 0 ? 'Free' : `৳${course.price}`}</span>
                      <div className="flex gap-1.5">
                        <Link href={`/admin/courses/${course.id}/videos`} title="Videos" aria-label="Manage videos" className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-600">
                          <Film className="h-4 w-4" />
                        </Link>
                        <Link href={`/courses/${course.slug}`} title="Preview" aria-label="Preview course" className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600">
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button type="button" onClick={() => openEdit(course)} title="Edit" aria-label="Edit course" className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-600">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => handleDelete(course.id)} title="Delete" aria-label="Delete course" className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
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
          <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl animate-scale-in">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <BookOpen className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{editingCourse ? 'Edit course' : 'New course'}</h2>
                  <p className="mt-0.5 text-xs text-slate-400">{editingCourse ? 'Update the course details' : 'Fill in the details below'}</p>
                </div>
              </div>
              <button type="button" onClick={closeModal} className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm transition hover:bg-slate-100" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto">
              <div className="space-y-4 p-5">
                <div>
                  <label className={labelCls}>Course title *</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => {
                      const val = e.target.value
                      set('title', val)
                      if (!editingCourse) {
                        const autoSlug = val.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9\u0980-\u09FF-]/g, '')
                        set('slug', autoSlug)
                      }
                    }}
                    className={inputCls}
                    placeholder="e.g., Diploma in Computer Science"
                  />
                </div>

                <div>
                  <label className={labelCls}>Slug *</label>
                  <input
                    type="text"
                    required
                    value={formData.slug}
                    onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                    className={inputCls}
                    placeholder="e.g., diploma-cse-1st-semester"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Category *</label>
                    <select required value={formData.category} onChange={(e) => set('category', e.target.value)} className={inputCls}>
                      {Object.entries(CATEGORY_META).map(([k, v]) => (
                        <option key={k} value={k}>{v.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Price (৳)</label>
                    <input type="number" min="0" value={formData.price} onChange={(e) => set('price', parseFloat(e.target.value) || 0)} className={inputCls} />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Semester (Diploma)</label>
                    <input type="number" min="1" max="7" value={formData.semester} onChange={(e) => set('semester', e.target.value)} className={inputCls} placeholder="1-7" />
                  </div>
                  <div>
                    <label className={labelCls}>Duration</label>
                    <input type="text" value={formData.duration} onChange={(e) => set('duration', e.target.value)} className={inputCls} placeholder="e.g., 6 months" />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Description</label>
                  <textarea rows={3} value={formData.description} onChange={(e) => set('description', e.target.value)} className={inputCls} placeholder="Short course description…" />
                </div>

                <div>
                  <label className={labelCls}>Thumbnail image</label>
                  {formData.thumbnail && (
                    <div className="relative mb-3 h-36 overflow-hidden rounded-xl border border-slate-200">
                      <SmartImage src={formData.thumbnail} alt="Thumbnail preview" sizes="640px" />
                      <button type="button" onClick={() => set('thumbnail', '')} className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-slate-950/60 text-white transition hover:bg-slate-950/80" aria-label="Remove thumbnail">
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
                        if (file) handleThumbnailUpload(file)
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
                        <span className="text-sm font-semibold text-slate-600">{formData.thumbnail ? 'Change image' : 'Upload thumbnail'}</span>
                        <span className="text-xs text-slate-400">Max 5MB</span>
                      </>
                    )}
                  </label>
                </div>

                <div>
                  <label className={labelCls}>Requirements (one per line)</label>
                  <textarea rows={3} value={formData.requirements} onChange={(e) => set('requirements', e.target.value)} className={inputCls} placeholder="Basic computer knowledge" />
                </div>

                <button type="button" onClick={() => set('isPublished', !formData.isPublished)} className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:bg-slate-50">
                  <span className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', formData.isPublished ? 'bg-brand-600' : 'bg-slate-200')}>
                    <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform', formData.isPublished ? 'translate-x-5.5 left-0.5' : 'left-0.5')} />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-slate-800">{formData.isPublished ? 'Published' : 'Draft'}</span>
                    <span className="block text-xs text-slate-400">{formData.isPublished ? 'Students can see this course' : 'Not visible to students yet'}</span>
                  </span>
                </button>
              </div>

              <div className="flex gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
                <button type="button" onClick={closeModal} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="btn-primary flex-1">
                  {isSubmitting ? 'Saving…' : editingCourse ? 'Update course' : 'Create course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete course"
        message="This action cannot be undone. The course and all associated data will be permanently removed."
        confirmLabel="Delete"
        confirmColor="red"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteModal({ isOpen: false, id: null })}
      />
    </DashboardLayout>
  )
}
