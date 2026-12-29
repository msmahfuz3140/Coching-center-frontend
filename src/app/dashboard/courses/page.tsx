'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getSessionShared } from '@/lib/sessionClient'
import { fetchEnrollments, EnrollmentAuthError } from '@/lib/enrollmentClient'
import DashboardLayout from '@/components/layout/DashboardLayout'
import PageHeader from '@/components/ui/PageHeader'
import StatCard from '@/components/ui/StatCard'
import SmartImage from '@/components/ui/SmartImage'
import EmptyState from '@/components/ui/EmptyState'
import { Skeleton, SkeletonPage } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import {
  ArrowRight,
  BookOpen,
  BookMarked,
  CheckCircle2,
  Clock3,
  Compass,
  Crown,
  Film,
  GraduationCap,
  PlayCircle,
  Search,
  UserRound,
  XCircle,
} from 'lucide-react'

interface EnrollmentWithCourse {
  id: string
  enrolledAt: string
  completedAt: string | null
  progress: number
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  requestMessage: string | null
  responseMessage: string | null
  reviewedAt: string | null
  course: {
    id: string
    title: string
    slug: string
    description?: string
    category: string
    thumbnail?: string | null
    instructor?: { id: string; name: string | null; email: string }
    _count?: { enrollments: number; videos: number }
    videos?: unknown[]
    syllabus?: unknown[]
  }
}

type FilterTab = 'all' | 'APPROVED' | 'PENDING' | 'REJECTED'

const categoryLabels: Record<string, string> = {
  DIPLOMA: 'Diploma',
  DUET_TECH: 'DUET Tech',
  DUET_NON_TECH: 'DUET Non-Tech',
  SSC_9_10: 'SSC 9-10',
  POLYTECHNIC_ADMISSION: 'Polytechnic',
  REFERRED_BATCH: 'Referred',
}

const STATUS_META: Record<
  EnrollmentWithCourse['status'],
  { label: string; badge: string; dot: string; bar: string; icon: typeof CheckCircle2 }
> = {
  APPROVED: {
    label: 'Active',
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100',
    dot: 'bg-emerald-500',
    bar: 'from-emerald-500 to-teal-500',
    icon: CheckCircle2,
  },
  PENDING: {
    label: 'Pending',
    badge: 'bg-amber-50 text-amber-700 ring-1 ring-amber-100',
    dot: 'bg-amber-500',
    bar: 'from-amber-400 to-orange-500',
    icon: Clock3,
  },
  REJECTED: {
    label: 'Rejected',
    badge: 'bg-rose-50 text-rose-700 ring-1 ring-rose-100',
    dot: 'bg-rose-500',
    bar: 'from-rose-500 to-red-500',
    icon: XCircle,
  },
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function MyCoursesPage() {
  const [session, setSession] = useState<{ user: { role?: string } } | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [enrollments, setEnrollments] = useState<EnrollmentWithCourse[]>([])
  const [activeTab, setActiveTab] = useState<FilterTab>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const router = useRouter()

  useEffect(() => {
    async function init() {
      try {
        const { data } = await getSessionShared()
        if (!data) {
          router.push('/login')
          return
        }
        setSession(data as typeof session)

        const enrollmentsData = await fetchEnrollments()
        setEnrollments(enrollmentsData as EnrollmentWithCourse[])
      } catch (err) {
        if (err instanceof EnrollmentAuthError && err.status === 401) {
          router.push('/login')
          return
        }
        console.error(err)
      } finally {
        setIsLoading(false)
      }
    }
    init()
  }, [router])

  const approved = useMemo(() => enrollments.filter((e) => e.status === 'APPROVED'), [enrollments])
  const pending = useMemo(() => enrollments.filter((e) => e.status === 'PENDING'), [enrollments])
  const rejected = useMemo(() => enrollments.filter((e) => e.status === 'REJECTED'), [enrollments])

  const filtered = useMemo(
    () =>
      enrollments
        .filter((e) => activeTab === 'all' || e.status === activeTab)
        .filter((e) => e.course.title.toLowerCase().includes(searchQuery.toLowerCase())),
    [enrollments, activeTab, searchQuery]
  )

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: enrollments.length },
    { id: 'APPROVED', label: 'Active', count: approved.length },
    { id: 'PENDING', label: 'Pending', count: pending.length },
    { id: 'REJECTED', label: 'Rejected', count: rejected.length },
  ]

  const emptyTitle = searchQuery
    ? 'No courses found'
    : activeTab === 'all'
      ? 'No courses yet'
      : `No ${activeTab.toLowerCase()} courses`

  if (isLoading) {
    return (
      <DashboardLayout>
        <SkeletonPage stats={4} cards={6} />
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-5 sm:space-y-6">
        <PageHeader
          eyebrow="Student portal"
          title="My courses"
          description="Track your learning journey, course progress and enrollment requests in one place."
          icon={<GraduationCap className="h-7 w-7" />}
          actions={
            <Link
              href="/courses"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:bg-brand-50"
            >
              <Compass className="h-4 w-4" /> Browse courses
            </Link>
          }
          stats={
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <BookMarked className="h-3.5 w-3.5" /> {enrollments.length} enrolled
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" /> {approved.length} active
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <Clock3 className="h-3.5 w-3.5 text-amber-300" /> {pending.length} pending
              </span>
            </>
          }
        />

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total enrolled" value={enrollments.length} icon={<BookMarked className="h-5 w-5" />} tone="brand" />
          <StatCard label="Active courses" value={approved.length} icon={<CheckCircle2 className="h-5 w-5" />} tone="emerald" />
          <StatCard label="Pending approval" value={pending.length} icon={<Clock3 className="h-5 w-5" />} tone="amber" />
          <StatCard label="Rejected" value={rejected.length} icon={<XCircle className="h-5 w-5" />} tone="rose" />
        </div>

        <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="hide-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition',
                  activeTab === tab.id
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                    activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                  )}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Search courses…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="field !pl-10"
              aria-label="Search enrolled courses"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="card-surface">
            <EmptyState
              icon={<BookOpen className="h-7 w-7" />}
              title={emptyTitle}
              description={
                searchQuery
                  ? `No courses match “${searchQuery}”. Try a different keyword.`
                  : 'Browse our catalogue and request enrollment to start learning.'
              }
              action={
                <Link href="/courses" className="btn-primary">
                  Browse courses <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((enrollment) => {
              const meta = STATUS_META[enrollment.status]
              const StatusIcon = meta.icon
              const catLabel = categoryLabels[enrollment.course.category] || enrollment.course.category

              return (
                <article
                  key={enrollment.id}
                  className="group card-surface flex flex-col overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-card"
                >
                  <div className="relative h-44 overflow-hidden bg-slate-100">
                    <SmartImage
                      src={enrollment.course.thumbnail}
                      alt={enrollment.course.title}
                      sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      className="transition-transform duration-500 group-hover:scale-[1.04]"
                      fallback={<BookOpen className="h-10 w-10 text-brand-300" />}
                    />
                    <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-slate-950/55 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
                          {catLabel}
                        </span>
                      </div>
                      <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold backdrop-blur-sm', meta.badge)}>
                        <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} /> {meta.label}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 transition-colors group-hover:text-brand-700">
                      {enrollment.course.title}
                    </h3>

                    {enrollment.course.instructor && (
                      <p className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-400">
                        <UserRound className="h-3 w-3" />
                        {enrollment.course.instructor.name || enrollment.course.instructor.email}
                      </p>
                    )}

                    {enrollment.course.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">{enrollment.course.description}</p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3 w-3" /> {formatDate(enrollment.enrolledAt)}
                      </span>
                      {enrollment.course._count && (
                        <span className="inline-flex items-center gap-1">
                          <Film className="h-3 w-3" /> {enrollment.course._count.videos} videos
                        </span>
                      )}
                    </div>

                    {enrollment.status === 'APPROVED' && (
                      <div className="mt-4">
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-slate-500">Progress</span>
                          <span className="text-[11px] font-bold text-brand-600">{Math.round(enrollment.progress || 0)}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-500', meta.bar)}
                            style={{ width: `${Math.max(0, Math.min(100, enrollment.progress || 0))}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {enrollment.status === 'REJECTED' && enrollment.responseMessage && (
                      <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-rose-500">Admin response</p>
                        <p className="mt-0.5 text-xs text-rose-700">{enrollment.responseMessage}</p>
                      </div>
                    )}

                    {enrollment.status === 'PENDING' && (
                      <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-100 bg-amber-50 p-3">
                        <Clock3 className="h-4 w-4 shrink-0 text-amber-500" />
                        <p className="text-xs font-medium text-amber-700">Awaiting admin approval</p>
                      </div>
                    )}

                    <div className="mt-4 flex-1" />

                    <div className="mt-2">
                      {enrollment.status === 'APPROVED' && (
                        <Link
                          href={`/courses/${enrollment.course.slug}`}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
                        >
                          <PlayCircle className="h-4 w-4" /> Continue learning
                        </Link>
                      )}
                      {enrollment.status === 'PENDING' && (
                        <Link
                          href={`/courses/${enrollment.course.slug}`}
                          className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 py-2.5 text-sm font-bold text-amber-700 transition hover:bg-amber-100"
                        >
                          View course details
                        </Link>
                      )}
                      {enrollment.status === 'REJECTED' && (
                        <Link
                          href={`/courses/${enrollment.course.slug}`}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
                        >
                          Request again <ArrowRight className="h-4 w-4" />
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {session?.user?.role === 'ADMIN' && (
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-brand-100 bg-brand-50 p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
                <Crown className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-brand-900">Admin actions</h3>
                <p className="text-xs text-brand-700/80">Manage all courses and enrollment requests.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/admin/courses" className="btn-primary">
                <BookOpen className="h-4 w-4" /> Manage courses
              </Link>
              <Link href="/admin/enrollments" className="btn-secondary">
                Manage enrollments
              </Link>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
