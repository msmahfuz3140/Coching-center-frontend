'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getSessionShared } from '@/lib/sessionClient'
import { fetchEnrollments, EnrollmentAuthError } from '@/lib/enrollmentClient'
import DashboardLayout from '@/components/layout/DashboardLayout'
import PageHeader from '@/components/ui/PageHeader'
import StatCard from '@/components/ui/StatCard'
import EmptyState from '@/components/ui/EmptyState'
import { SkeletonPage } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import {
  ArrowRight,
  BookOpen,
  BookMarked,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FolderOpen,
  GraduationCap,
  Layers,
  ListChecks,
  Rocket,
  TriangleAlert,
} from 'lucide-react'

interface Enrollment {
  id: string
  status: string
  progress: number
  enrolledAt: string
  course: {
    id: string
    title: string
    slug: string
    category: string
    syllabus: {
      id: string
      title: string
      orderIndex: number
      topics: {
        id: string
        title: string
        duration?: string | null
        orderIndex: number
      }[]
    }[]
    _count?: { videos: number; enrollments: number }
  }
}

const CATEGORY_LABELS: Record<string, string> = {
  DIPLOMA: 'Diploma',
  DUET_TECH: 'DUET Tech',
  DUET_NON_TECH: 'DUET Non-Tech',
  SSC_9_10: 'SSC 9-10',
  POLYTECHNIC_ADMISSION: 'Polytechnic',
  REFERRED_BATCH: 'Referred',
}

const CATEGORY_GRADIENTS: Record<string, string> = {
  DIPLOMA: 'from-brand-500 to-brand-700',
  DUET_TECH: 'from-violet-500 to-purple-700',
  DUET_NON_TECH: 'from-rose-500 to-red-600',
  SSC_9_10: 'from-emerald-500 to-teal-600',
  POLYTECHNIC_ADMISSION: 'from-amber-500 to-orange-600',
  REFERRED_BATCH: 'from-cyan-500 to-blue-600',
}

export default function AssignmentsPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<string>('overview')
  const router = useRouter()

  useEffect(() => {
    async function init() {
      try {
        const { data } = await getSessionShared()
        if (!data) {
          router.push('/login')
          return
        }

        const enrollmentsData = await fetchEnrollments()
        const approved = (enrollmentsData as Enrollment[]).filter((e) => e.status === 'APPROVED')
        setEnrollments(approved)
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

  const totalTopics = useMemo(
    () =>
      enrollments.reduce(
        (acc, e) => acc + (e.course.syllabus?.reduce((s, syl) => s + (syl.topics?.length || 0), 0) || 0),
        0
      ),
    [enrollments]
  )

  if (isLoading) {
    return (
      <DashboardLayout>
        <SkeletonPage stats={3} cards={4} />
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-5 sm:space-y-6">
        <PageHeader
          eyebrow="Learning tasks"
          title="Assignments & syllabus"
          description="Review every chapter and topic in your active courses and keep track of your learning progress."
          icon={<ClipboardList className="h-7 w-7" />}
          actions={
            <Link
              href="/courses"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:bg-brand-50"
            >
              Browse courses
            </Link>
          }
          stats={
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <BookMarked className="h-3.5 w-3.5" /> {enrollments.length} active courses
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <ListChecks className="h-3.5 w-3.5 text-emerald-300" /> {totalTopics} topics
              </span>
            </>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Active courses" value={enrollments.length} icon={<BookMarked className="h-5 w-5" />} tone="brand" />
          <StatCard label="Total topics" value={totalTopics} icon={<ListChecks className="h-5 w-5" />} tone="violet" />
          <StatCard
            label="In progress"
            value={enrollments.filter((e) => (e.progress || 0) > 0 && (e.progress || 0) < 100).length}
            icon={<Rocket className="h-5 w-5" />}
            tone="emerald"
          />
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
            <TriangleAlert className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-amber-900">Assignments feature coming soon</p>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-700">
              Online submission and grading are under development. For now, use the syllabuses below to track what you have
              covered in each course.
            </p>
          </div>
        </div>

        {enrollments.length === 0 ? (
          <div className="card-surface">
            <EmptyState
              icon={<GraduationCap className="h-7 w-7" />}
              title="No active courses"
              description="Enroll in a course to see its syllabus topics and track your learning progress."
              action={
                <Link href="/courses" className="btn-primary">
                  Browse courses <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
          </div>
        ) : (
          <>
            <div className="card-surface p-4 sm:p-5">
              <h2 className="mb-3 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Select course</h2>
              <div className="hide-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition',
                    activeTab === 'overview' ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  )}
                >
                  <Layers className="h-4 w-4" /> Overview
                </button>
                {enrollments.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => setActiveTab(e.id)}
                    className={cn(
                      'inline-flex max-w-[220px] shrink-0 items-center gap-2 truncate rounded-xl px-3.5 py-2 text-xs font-bold transition',
                      activeTab === e.id ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    )}
                  >
                    <BookOpen className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{e.course.title}</span>
                  </button>
                ))}
              </div>
            </div>

            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {enrollments.map((e) => {
                  const grad = CATEGORY_GRADIENTS[e.course.category] || CATEGORY_GRADIENTS.DIPLOMA
                  const topicCount = e.course.syllabus?.reduce((s, syl) => s + (syl.topics?.length || 0), 0) || 0
                  return (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => setActiveTab(e.id)}
                      className="group card-surface p-5 text-left transition hover:-translate-y-0.5 hover:shadow-card"
                    >
                      <div className="mb-4 flex items-center gap-3.5">
                        <span className={cn('flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md', grad)}>
                          <BookOpen className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-slate-900 transition-colors group-hover:text-brand-700">
                            {e.course.title}
                          </p>
                          <p className="text-xs text-slate-400">{CATEGORY_LABELS[e.course.category] || e.course.category}</p>
                        </div>
                      </div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">Progress</span>
                        <span className="text-xs font-bold text-brand-600">{Math.round(e.progress || 0)}%</span>
                      </div>
                      <div className="mb-3 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={cn('h-full rounded-full bg-gradient-to-r', grad)}
                          style={{ width: `${Math.max(0, Math.min(100, e.progress || 0))}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>
                          {e.course.syllabus?.length || 0} chapters · {topicCount} topics
                        </span>
                        <span className="flex items-center gap-1 font-bold text-brand-600 group-hover:underline">
                          View syllabus <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {enrollments.map(
              (e) =>
                activeTab === e.id && (
                  <div key={e.id} className="space-y-4">
                    <div
                      className={cn(
                        'relative overflow-hidden rounded-2xl bg-gradient-to-r p-5 text-white shadow-lg sm:p-6',
                        CATEGORY_GRADIENTS[e.course.category] || CATEGORY_GRADIENTS.DIPLOMA
                      )}
                    >
                      <div className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-white/10" />
                      <div className="relative flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-white/70">
                            {CATEGORY_LABELS[e.course.category] || e.course.category}
                          </p>
                          <h2 className="mt-0.5 text-xl font-extrabold">{e.course.title}</h2>
                        </div>
                        <Link
                          href={`/courses/${e.course.slug}`}
                          className="shrink-0 rounded-xl border border-white/30 bg-white/15 px-4 py-2 text-sm font-bold text-white transition hover:bg-white/25"
                        >
                          Go to course <ArrowRight className="inline h-3.5 w-3.5" />
                        </Link>
                      </div>
                      <div className="relative mt-4">
                        <div className="mb-1 flex justify-between text-sm">
                          <span className="text-white/80">Overall progress</span>
                          <span className="font-bold">{Math.round(e.progress || 0)}%</span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-white/20">
                          <div
                            className="h-full rounded-full bg-white"
                            style={{ width: `${Math.max(0, Math.min(100, e.progress || 0))}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {!e.course.syllabus || e.course.syllabus.length === 0 ? (
                      <div className="card-surface">
                        <EmptyState
                          icon={<FolderOpen className="h-7 w-7" />}
                          title="No syllabus available yet"
                          description="The instructor hasn't added syllabus content for this course yet."
                        />
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {[...e.course.syllabus]
                          .sort((a, b) => a.orderIndex - b.orderIndex)
                          .map((chapter, ci) => (
                            <div key={chapter.id} className="card-surface overflow-hidden">
                              <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700">
                                  {ci + 1}
                                </span>
                                <div>
                                  <h3 className="text-sm font-bold text-slate-900">{chapter.title}</h3>
                                  <p className="text-[11px] text-slate-400">{chapter.topics?.length || 0} topics</p>
                                </div>
                              </div>

                              {chapter.topics && chapter.topics.length > 0 ? (
                                <div className="divide-y divide-slate-50">
                                  {[...chapter.topics]
                                    .sort((a, b) => a.orderIndex - b.orderIndex)
                                    .map((topic, ti) => (
                                      <div
                                        key={topic.id}
                                        className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50"
                                      >
                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-slate-200 text-[10px] font-bold text-slate-400 transition group-hover:border-brand-400 group-hover:text-brand-600">
                                          {ti + 1}
                                        </span>
                                        <p className="min-w-0 flex-1 text-sm font-medium text-slate-800 transition-colors group-hover:text-brand-700">
                                          {topic.title}
                                        </p>
                                        {topic.duration && (
                                          <span className="flex shrink-0 items-center gap-1 text-[11px] text-slate-400">
                                            <Clock3 className="h-3 w-3" /> {topic.duration}
                                          </span>
                                        )}
                                      </div>
                                    ))}
                                </div>
                              ) : (
                                <div className="px-5 py-4 text-center">
                                  <p className="text-xs text-slate-400">No topics in this chapter yet</p>
                                </div>
                              )}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  )
}
