'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { getSessionShared } from '@/lib/sessionClient'
import { invalidateEnrollments } from '@/lib/enrollmentClient'
import { invalidateSubjectVideoCache } from '@/lib/subjectCache'
import toast from 'react-hot-toast'
import VideoPlayer from '@/components/VideoPlayer'
import SmartImage from '@/components/ui/SmartImage'
import EmptyState from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Folder,
  FolderOpen,
  GraduationCap,
  Info,
  Layers,
  Lock,
  Mail,
  Phone,
  Play,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'
import {
  fetchSubjectVideos,
  peekSubjectVideos,
  type SubjectVideo,
  type SubjectVideoPage,
} from '@/lib/subjectCache'

interface Subject {
  id: string
  name: string
  description: string | null
  orderIndex: number
  _count?: { videos: number }
}

interface Course {
  id: string
  title: string
  slug: string
  description?: string
  thumbnail?: string
  price: number
  category: string
  semester?: number
  duration?: string
  instructor: { id: string; name?: string; email: string; phone?: string }
  isPublished: boolean
  syllabus?: any[]
  subjects?: Subject[]
  videos?: SubjectVideo[]
  _count?: { enrollments: number; videos: number }
}

type Video = SubjectVideo

const CATEGORIES = [
  { id: 'DIPLOMA', label: 'Diploma' },
  { id: 'DUET_TECH', label: 'DUET Tech' },
  { id: 'DUET_NON_TECH', label: 'DUET Non-Tech' },
  { id: 'SSC_9_10', label: 'SSC 9-10' },
  { id: 'POLYTECHNIC_ADMISSION', label: 'Polytechnic Admission' },
  { id: 'REFERRED_BATCH', label: 'Referred Batch' },
]

export default function CourseDetailsPage() {
  const params = useParams()
  const [course, setCourse] = useState<Course | null>(null)
  const [session, setSession] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [requesting, setRequesting] = useState(false)
  const [hasAccess, setHasAccess] = useState(false)
  const [currentVideo, setCurrentVideo] = useState<Video | null>(null)
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false)

  // Subject-wise navigation
  const [activeSubject, setActiveSubject] = useState<{ id: string; name: string; description?: string | null } | null>(null)
  const [subjectVideos, setSubjectVideos] = useState<SubjectVideo[]>([])
  const [subjectTotal, setSubjectTotal] = useState(0)
  const [subjectPage, setSubjectPage] = useState(1)
  const [subjectHasMore, setSubjectHasMore] = useState(false)
  const [loadingSubjectVideos, setLoadingSubjectVideos] = useState(false)

  const applyVideoPage = (data: SubjectVideoPage, append: boolean) => {
    setSubjectVideos((prev) => {
      if (!append) return data.videos
      const seen = new Set(prev.map((v) => v.id))
      return [...prev, ...data.videos.filter((v) => !seen.has(v.id))]
    })
    setSubjectTotal(data.total)
    setSubjectPage(data.page)
    setSubjectHasMore(data.hasMore)
    setHasAccess(data.hasAccess)
  }

  const openSubject = async (subject: { id: string; name: string; description?: string | null }) => {
    setActiveSubject(subject)
    setCurrentVideo(null)
    setSubjectVideos([])
    setSubjectTotal(0)
    setSubjectPage(1)
    setSubjectHasMore(false)

    const cacheParams = {
      courseSlug: String(params.slug),
      subjectId: subject.id,
      page: 1,
      limit: 12,
      userScope: session?.user?.id ?? 'anon',
    }

    const cached = peekSubjectVideos(cacheParams)
    if (cached) {
      applyVideoPage(cached, false)
      return
    }

    setLoadingSubjectVideos(true)
    try {
      const data = await fetchSubjectVideos(cacheParams)
      applyVideoPage(data, false)
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load videos')
    } finally {
      setLoadingSubjectVideos(false)
    }
  }

  const loadMoreSubjectVideos = async () => {
    if (!activeSubject || loadingSubjectVideos || !subjectHasMore) return
    setLoadingSubjectVideos(true)
    try {
      const data = await fetchSubjectVideos({
        courseSlug: String(params.slug),
        subjectId: activeSubject.id,
        page: subjectPage + 1,
        limit: 12,
        userScope: session?.user?.id ?? 'anon',
      })
      applyVideoPage(data, true)
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load more videos')
    } finally {
      setLoadingSubjectVideos(false)
    }
  }

  const backToSubjects = () => {
    setActiveSubject(null)
    setSubjectVideos([])
    setCurrentVideo(null)
    setSubjectTotal(0)
  }

  const loadCourseAndSession = async () => {
    try {
      setLoading(true)
      const { data: sessionData } = await getSessionShared()
      setSession(sessionData)

      // The course endpoint computes hasAccess server-side from the
      // enrollment row (single source of truth), so no second
      // /api/enrollments request is needed and the lock can never disagree
      // with the sanitized video payload.
      const res = await fetch(`/api/courses/${params.slug}`, { cache: 'no-store' })
      if (!res.ok) throw new Error('Course not found')
      const courseData = await res.json()
      const normalizedCourse = courseData?.course || courseData
      setCourse(normalizedCourse)
      setHasAccess(Boolean(normalizedCourse?.hasAccess))
    } catch (error) {
      toast.error('Failed to load course')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCourseAndSession()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.slug])

  useEffect(() => {
    const onFocus = () => {
      invalidateSubjectVideoCache()
      loadCourseAndSession()
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.slug])

  const handleRequestAccess = async () => {
    if (!session) {
      toast.error('Please login')
      return
    }
    if (!course) return
    try {
      setRequesting(true)
      const res = await fetch('/api/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ courseId: course.id }),
      })
      if (!res.ok) throw new Error((await res.json()).error || 'Failed')
      toast.success('Enrollment request sent! Admin will review it shortly.')
      invalidateEnrollments()
      invalidateSubjectVideoCache()
      setIsEnrollModalOpen(false)
    } catch (error: any) {
      toast.error(error.message || 'Failed')
    } finally {
      setRequesting(false)
    }
  }

  const handleEnrollClick = () => {
    if (!session) {
      toast.error('Please login to enroll')
      return
    }
    setIsEnrollModalOpen(true)
  }

  const getLabel = (cat: string) => CATEGORIES.find((c) => c.id === cat)?.label || cat

  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`
  }

  if (loading) {
    return (
      <div className="container-page py-6 sm:py-10">
        <div className="space-y-6">
          <Skeleton className="h-56 rounded-3xl sm:h-64" />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <div className="card-surface p-6">
                <Skeleton className="h-5 w-40" />
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-20 rounded-xl" />
                  ))}
                </div>
              </div>
            </div>
            <div className="card-surface space-y-3 p-6">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-4/5" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="container-page py-16">
        <div className="card-surface mx-auto max-w-md">
          <EmptyState
            icon={<BookOpen className="h-7 w-7" />}
            title="Course not found"
            description="This course does not exist or has been removed."
            action={
              <Link href="/courses" className="btn-primary">
                Back to courses
              </Link>
            }
          />
        </div>
      </div>
    )
  }

  const canWatch = (v: Video) => hasAccess || v.isFree

  const subjects = course.subjects ?? []
  const uncategorizedVideos = (course.videos ?? []).filter((v) => !v.subjectId)
  const totalVideos = course._count?.videos ?? course.videos?.length ?? 0

  const getYoutubeId = (url: string) =>
    url.match(/(?:youtube\.com\/embed\/|v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/)?.[1] || ''

  return (
    <div className="pb-16">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10 bg-slate-950 text-white">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-16 h-72 w-72 rounded-full bg-accent-600/25 blur-3xl" />

        <div className="container-page relative py-8 sm:py-12">
          <Link
            href="/courses"
            className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All courses
          </Link>

          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-brand-100">
                  <GraduationCap className="h-3.5 w-3.5" /> {getLabel(course.category)}
                </span>
                {course.semester && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-300">
                    Semester {course.semester}
                  </span>
                )}
                {hasAccess ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-bold text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" /> Enrolled
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-300">
                    <Lock className="h-3.5 w-3.5" /> Locked
                  </span>
                )}
              </div>

              <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl">{course.title}</h1>
              {course.description && (
                <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">{course.description}</p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
                {course.instructor?.name && (
                  <span className="inline-flex items-center gap-1.5">
                    <UserRound className="h-3.5 w-3.5" /> {course.instructor.name}
                  </span>
                )}
                {totalVideos > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <Play className="h-3.5 w-3.5" /> {totalVideos} video{totalVideos === 1 ? '' : 's'}
                  </span>
                )}
                {subjects.length > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" /> {subjects.length} subject{subjects.length === 1 ? '' : 's'}
                  </span>
                )}
                {course.duration && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 className="h-3.5 w-3.5" /> {course.duration}
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col">
              <button
                type="button"
                onClick={handleEnrollClick}
                disabled={requesting || hasAccess}
                className={cn(
                  'inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold shadow-lg transition',
                  hasAccess
                    ? 'cursor-default bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30'
                    : 'bg-white text-slate-900 hover:-translate-y-0.5 hover:bg-brand-50'
                )}
              >
                {hasAccess ? <CheckCircle2 className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                {requesting ? 'Enrolling…' : hasAccess ? 'Enrolled' : 'Enroll now'}
              </button>
              {!hasAccess && course.price > 0 && (
                <p className="text-center text-xs text-slate-400">
                  Course fee <span className="font-bold text-white">৳{course.price}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="container-page py-6 sm:py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main */}
          <div className="space-y-6 lg:col-span-2">
            {activeSubject ? (
              <div className="space-y-4">
                <div className="card-surface flex items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={backToSubjects}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition hover:bg-slate-200"
                      title="Back to subjects"
                      aria-label="Back to subjects"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div className="min-w-0">
                      <h2 className="flex items-center gap-2 truncate text-sm font-bold text-slate-900">
                        <FolderOpen className="h-4 w-4 text-amber-500" /> {activeSubject.name}
                      </h2>
                      <p className="text-[11px] text-slate-400">
                        {subjectTotal} video{subjectTotal === 1 ? '' : 's'} in this folder
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={backToSubjects}
                    className="shrink-0 text-xs font-bold text-brand-600 transition hover:text-brand-700"
                  >
                    All subjects
                  </button>
                </div>

                {currentVideo && <VideoPlayer video={currentVideo} hasAccess={hasAccess} />}

                {loadingSubjectVideos && subjectVideos.length === 0 ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="card-surface overflow-hidden">
                        <Skeleton className="aspect-video rounded-none" />
                        <div className="space-y-2 p-3">
                          <Skeleton className="h-3.5 w-3/4" />
                          <Skeleton className="h-3 w-1/3" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : subjectVideos.length === 0 ? (
                  <div className="card-surface">
                    <EmptyState
                      icon={<Folder className="h-7 w-7" />}
                      title="No videos yet"
                      description="This subject folder has no videos. Check back soon."
                    />
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {subjectVideos.map((video) => {
                        const thumb = getYoutubeId(video.youtubeUrl)
                        const watchable = canWatch(video)
                        return (
                          <button
                            key={video.id}
                            type="button"
                            onClick={() => setCurrentVideo(video)}
                            className={cn(
                              'group overflow-hidden rounded-2xl border bg-white text-left transition-all',
                              currentVideo?.id === video.id
                                ? 'border-brand-500 ring-2 ring-brand-100'
                                : 'border-slate-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card'
                            )}
                          >
                            <div className="relative aspect-video bg-gradient-to-br from-slate-800 to-slate-900">
                              {thumb ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={`https://img.youtube.com/vi/${thumb}/mqdefault.jpg`}
                                  alt=""
                                  loading="lazy"
                                  decoding="async"
                                  className="h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-100"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                  <Play className="h-9 w-9 text-white/25" />
                                </div>
                              )}

                              <div className="absolute inset-0 flex items-center justify-center">
                                <span
                                  className={cn(
                                    'flex h-11 w-11 items-center justify-center rounded-full shadow-lg transition',
                                    watchable ? 'bg-brand-600/90 group-hover:bg-brand-600' : 'bg-slate-900/80'
                                  )}
                                >
                                  {watchable ? (
                                    <Play className="ml-0.5 h-5 w-5 text-white" fill="currentColor" />
                                  ) : (
                                    <Lock className="h-5 w-5 text-white" />
                                  )}
                                </span>
                              </div>

                              {video.isFree && (
                                <span className="absolute left-2 top-2 rounded bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white">
                                  Free
                                </span>
                              )}
                              {video.duration ? (
                                <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                                  {formatDuration(video.duration)}
                                </span>
                              ) : null}
                            </div>
                            <div className="p-3">
                              <p className="line-clamp-2 text-sm font-semibold text-slate-900">{video.title}</p>
                              {!watchable && <p className="mt-1 text-[11px] font-medium text-amber-600">Enroll to watch</p>}
                            </div>
                          </button>
                        )
                      })}
                    </div>

                    {subjectHasMore && (
                      <div className="text-center">
                        <button
                          type="button"
                          onClick={loadMoreSubjectVideos}
                          disabled={loadingSubjectVideos}
                          className="btn-secondary"
                        >
                          {loadingSubjectVideos ? 'Loading…' : 'Load more videos'}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="card-surface p-5 sm:p-6">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                      <Layers className="h-4.5 w-4.5 text-brand-500" /> Subjects
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-500">Choose a subject folder to see only its videos.</p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">
                    {subjects.length} folder{subjects.length === 1 ? '' : 's'}
                  </span>
                </div>

                {subjects.length === 0 && uncategorizedVideos.length === 0 ? (
                  <EmptyState
                    icon={<Play className="h-7 w-7" />}
                    title="No videos available yet"
                    description="The instructor hasn't published lessons for this course yet."
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {subjects.map((subject) => (
                      <button
                        key={subject.id}
                        type="button"
                        onClick={() => openSubject(subject)}
                        className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left transition-all hover:border-brand-300 hover:bg-brand-50/40"
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
                          <Folder className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-brand-700">{subject.name}</p>
                          <p className="text-xs text-slate-400">
                            {subject._count?.videos ?? 0} video{(subject._count?.videos ?? 0) === 1 ? '' : 's'}
                          </p>
                          {subject.description && <p className="mt-0.5 truncate text-[11px] text-slate-400">{subject.description}</p>}
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-brand-500" />
                      </button>
                    ))}

                    {uncategorizedVideos.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          openSubject({ id: 'uncategorized', name: 'Uncategorized', description: 'Videos not yet assigned to a subject folder' })
                        }
                        className="group flex items-center gap-3 rounded-xl border border-dashed border-slate-300 p-4 text-left transition-all hover:border-brand-300 hover:bg-brand-50/40"
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                          <FolderOpen className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-brand-700">Uncategorized</p>
                          <p className="text-xs text-slate-400">
                            {uncategorizedVideos.length} video{uncategorizedVideos.length === 1 ? '' : 's'}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-brand-500" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {course.syllabus && course.syllabus.length > 0 && (
              <div className="card-surface p-5 sm:p-6">
                <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
                  <BookOpen className="h-4.5 w-4.5 text-brand-500" /> Syllabus
                </h2>
                <div className="space-y-3">
                  {course.syllabus.map((item: any, i: number) => (
                    <div key={item.id || i} className="border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                      <h3 className="flex items-center gap-2.5 text-sm font-semibold text-slate-800">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">
                          {i + 1}
                        </span>
                        {item.title || `Module ${i + 1}`}
                      </h3>
                      {item.topics?.length > 0 && (
                        <ul className="ml-8 mt-2 space-y-1">
                          {item.topics.map((t: any, ti: number) => (
                            <li key={t.id || ti} className="flex items-center gap-1.5 text-sm text-slate-600">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                              {t.title || t}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            <div className="card-surface overflow-hidden">
              <div className="relative h-32 bg-slate-100">
                <SmartImage src={course.thumbnail} alt={course.title} sizes="(max-width: 1024px) 100vw, 33vw" />
              </div>
              <div className="p-5">
                <h2 className="text-sm font-bold text-slate-900">Course information</h2>
                <dl className="mt-3 space-y-2.5 text-sm">
                  {course.duration && (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-slate-500">Duration</dt>
                      <dd className="font-semibold text-slate-800">{course.duration}</dd>
                    </div>
                  )}
                  {course.semester && (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-slate-500">Semester</dt>
                      <dd className="font-semibold text-slate-800">{course.semester}</dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Category</dt>
                    <dd className="font-semibold text-slate-800">{getLabel(course.category)}</dd>
                  </div>
                  {subjects.length > 0 && (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-slate-500">Subjects</dt>
                      <dd className="font-semibold text-slate-800">{subjects.length}</dd>
                    </div>
                  )}
                  {totalVideos > 0 && (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-slate-500">Videos</dt>
                      <dd className="font-semibold text-slate-800">{totalVideos}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>

            {course.instructor && (
              <div className="card-surface p-5">
                <h2 className="text-sm font-bold text-slate-900">Instructor</h2>
                <div className="mt-3 flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-accent-600 text-sm font-bold text-white">
                    {(course.instructor.name || 'P')[0]?.toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{course.instructor.name || 'Instructor'}</p>
                    <p className="truncate text-[11px] text-slate-400">{course.instructor.email}</p>
                  </div>
                </div>
                {(course.instructor.email || course.instructor.phone) && (
                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs">
                    {course.instructor.email && (
                      <p className="flex items-center gap-2 text-slate-600">
                        <Mail className="h-3.5 w-3.5 text-slate-400" /> <span className="truncate">{course.instructor.email}</span>
                      </p>
                    )}
                    {course.instructor.phone && (
                      <p className="flex items-center gap-2 text-slate-600">
                        <Phone className="h-3.5 w-3.5 text-slate-400" /> {course.instructor.phone}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {!hasAccess && (
              <div className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-5">
                <p className="flex items-center gap-2 text-sm font-bold text-brand-900">
                  <Info className="h-4 w-4 text-brand-600" /> How enrollment works
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Send an enrollment request, then contact your instructor to get approved. Once approved, all course videos
                  unlock automatically.
                </p>
                <button type="button" onClick={handleEnrollClick} className="btn-primary mt-4 w-full">
                  Request enrollment <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* Enrollment Modal */}
      {isEnrollModalOpen && course && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsEnrollModalOpen(false)
          }}
        >
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm animate-fade-in" aria-hidden="true" />
          <div className="relative flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl animate-scale-in">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <GraduationCap className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Request enrollment</h3>
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">{course.title}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEnrollModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm transition hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex items-start gap-3 rounded-xl border border-brand-100 bg-brand-50 p-3.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                <p className="text-xs leading-relaxed text-brand-800">
                  To complete enrollment and get approved, please contact the instructor below.
                </p>
              </div>

              <div>
                <h4 className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Teacher contact</h4>
                <div className="space-y-2.5 rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
                      <UserRound className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium text-slate-400">Name</p>
                      <p className="truncate text-sm font-semibold text-slate-800">{course.instructor?.name || 'MD MASUM AHMED'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 border-t border-slate-200/70 pt-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
                      <Mail className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium text-slate-400">Email</p>
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {course.instructor?.email || 'polytechniceducationcc@gmail.com'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 border-t border-slate-200/70 pt-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
                      <Phone className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[10px] font-medium text-slate-400">Phone</p>
                      <p className="text-sm font-semibold text-slate-800">{course.instructor?.phone || '01401431745'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
              <button type="button" onClick={() => setIsEnrollModalOpen(false)} className="btn-secondary flex-1">
                Cancel
              </button>
              <button type="button" onClick={handleRequestAccess} disabled={requesting} className="btn-primary flex-1">
                {requesting ? 'Sending…' : 'Confirm request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
