'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import Link from 'next/link'
import { getSessionShared } from '@/lib/sessionClient'
import { invalidateEnrollments } from '@/lib/enrollmentClient'
import toast from 'react-hot-toast'
import SmartImage from '@/components/ui/SmartImage'
import EmptyState from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Code,
  Filter,
  GraduationCap,
  Grid,
  Info,
  Layout,
  Mail,
  Phone,
  School,
  Search,
  SearchX,
  SlidersHorizontal,
  Sparkles,
  UserRound,
  Users,
  Video,
  X,
} from 'lucide-react'

const CATEGORIES = [
  { id: 'DIPLOMA', label: 'Diploma', icon: GraduationCap },
  { id: 'DUET_TECH', label: 'DUET Tech', icon: Code },
  { id: 'DUET_NON_TECH', label: 'DUET Non-Tech', icon: Layout },
  { id: 'SSC_9_10', label: 'SSC 9-10', icon: BookOpen },
  { id: 'POLYTECHNIC_ADMISSION', label: 'Polytechnic', icon: School },
  { id: 'REFERRED_BATCH', label: 'Referred Batch', icon: Users },
]

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7]

export interface Course {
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
  _count?: { enrollments: number; videos: number }
}

const CATEGORY_GRADIENTS: Record<string, string> = {
  DIPLOMA: 'from-brand-500 to-brand-700',
  DUET_TECH: 'from-violet-500 to-purple-700',
  DUET_NON_TECH: 'from-rose-500 to-red-600',
  SSC_9_10: 'from-emerald-500 to-teal-700',
  POLYTECHNIC_ADMISSION: 'from-amber-500 to-orange-600',
  REFERRED_BATCH: 'from-cyan-500 to-blue-600',
}

const CATEGORY_SOFT: Record<string, string> = {
  DIPLOMA: 'bg-brand-50 text-brand-600',
  DUET_TECH: 'bg-violet-50 text-violet-600',
  DUET_NON_TECH: 'bg-rose-50 text-rose-600',
  SSC_9_10: 'bg-emerald-50 text-emerald-600',
  POLYTECHNIC_ADMISSION: 'bg-amber-50 text-amber-600',
  REFERRED_BATCH: 'bg-cyan-50 text-cyan-600',
}

const AVATAR_BG: Record<string, string> = {
  DIPLOMA: 'bg-brand-600',
  DUET_TECH: 'bg-violet-600',
  DUET_NON_TECH: 'bg-rose-600',
  SSC_9_10: 'bg-emerald-600',
  POLYTECHNIC_ADMISSION: 'bg-amber-600',
  REFERRED_BATCH: 'bg-cyan-600',
}

function getInitials(name?: string) {
  if (!name) return '?'
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export default function CoursesPage({ initialCourses }: { initialCourses: Course[] }) {
  const [courses, setCourses] = useState<Course[]>(initialCourses)
  const [session, setSession] = useState<any>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [selectedSemester, setSelectedSemester] = useState<number | null>(null)
  // The server already rendered the unfiltered catalogue, so the skeleton is
  // only needed when the page started without data (for example a build that
  // could not reach the database).
  const [loading, setLoading] = useState(initialCourses.length === 0)
  const [processing, setProcessing] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'latest' | 'popular' | 'price-asc' | 'price-desc'>('latest')
  const [showMobileFilters, setShowMobileFilters] = useState(false)
  const [selectedEnrollCourse, setSelectedEnrollCourse] = useState<Course | null>(null)
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false)

  useEffect(() => {
    const loadSessionData = async () => {
      try {
        const { data } = await getSessionShared()
        setSession(data)
      } catch {
        setSession(null)
      }
    }
    loadSessionData()
  }, [])

  // Skip the first (filterless) fetch when the server sent the catalogue.
  const skipFirstFetch = useRef(initialCourses.length > 0)

  useEffect(() => {
    if (skipFirstFetch.current) {
      skipFirstFetch.current = false
      if (!selectedCategory && !selectedSemester) return
    }

    const controller = new AbortController()

    const loadData = async () => {
      try {
        setLoading(true)
        const params = new URLSearchParams()
        if (selectedCategory) params.set('category', selectedCategory)
        if (selectedSemester) params.set('semester', selectedSemester.toString())

        const res = await fetch(`/api/courses?${params.toString()}`, { signal: controller.signal })
        if (!res.ok) throw new Error('Failed')
        const data = await res.json()
        setCourses(Array.isArray(data) ? data : data?.courses || [])
      } catch (error: any) {
        if (error?.name !== 'AbortError') {
          toast.error('Failed to load courses')
          console.error(error)
        }
      } finally {
        setLoading(false)
      }
    }
    loadData()

    return () => controller.abort()
  }, [selectedCategory, selectedSemester])

  const requestEnrollment = async (courseId: string) => {
    if (processing) return
    try {
      if (!session?.user) {
        toast.error('Please login to request enrollment')
        return
      }
      setProcessing(courseId)
      const res = await fetch('/api/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ courseId }),
      })
      if (!res.ok) {
        let msg = `Error ${res.status}: Failed`
        try {
          msg = (await res.json()).error || msg
        } catch {
          /* keep fallback message */
        }
        throw new Error(msg)
      }
      invalidateEnrollments()
      toast.success('Enrollment request sent!')
      setIsEnrollModalOpen(false)
    } catch (err: any) {
      toast.error(err?.message || 'Failed to send request')
    } finally {
      setProcessing(null)
    }
  }

  const handleEnrollClick = (course: Course) => {
    if (!session?.user) {
      toast.error('Please login to request enrollment')
      return
    }
    setSelectedEnrollCourse(course)
    setIsEnrollModalOpen(true)
  }

  const handleCategoryClick = (cat: string | null) => {
    setSelectedCategory(cat)
    if (cat !== 'DIPLOMA') setSelectedSemester(null)
  }

  const filteredCourses = searchQuery
    ? courses.filter(
        (c) =>
          c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : courses

  const visibleCourses = useMemo(() => {
    const list = [...filteredCourses]
    switch (sortBy) {
      case 'popular':
        return list.sort((a, b) => (b._count?.enrollments || 0) - (a._count?.enrollments || 0))
      case 'price-asc':
        return list.sort((a, b) => (a.price || 0) - (b.price || 0))
      case 'price-desc':
        return list.sort((a, b) => (b.price || 0) - (a.price || 0))
      default:
        return list
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courses, searchQuery, sortBy, selectedCategory, selectedSemester])

  const hasActiveFilters = Boolean(selectedCategory || selectedSemester || searchQuery)

  const clearFilters = () => {
    setSearchQuery('')
    setSelectedCategory(null)
    setSelectedSemester(null)
  }

  return (
    <div className="pb-16">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10 bg-slate-950 text-white">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-10 h-72 w-72 rounded-full bg-accent-600/25 blur-3xl" />

        <div className="container-page relative py-12 sm:py-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-200">
            <Sparkles className="h-3.5 w-3.5" /> Course catalogue
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Find the right course for{' '}
            <span className="bg-gradient-to-r from-brand-300 via-cyan-300 to-violet-300 bg-clip-text text-transparent">
              your next step
            </span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Explore expert-led polytechnic courses with structured subject folders, video lessons and progress tracking.
          </p>

          <div className="relative mt-7 max-w-2xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by course name or topic…"
              aria-label="Search courses"
              className="h-12 w-full rounded-xl border border-white/10 bg-white/95 pl-12 pr-11 text-sm font-medium text-slate-800 shadow-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 transition hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="container-page -mt-6">
        {/* Filters */}
        <div className="card-surface relative z-10 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between md:hidden">
            <h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Filters</h2>
            <button
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-bold text-brand-700"
            >
              <Filter className="h-3.5 w-3.5" /> {showMobileFilters ? 'Hide' : 'Show'}
            </button>
          </div>

          <div className={showMobileFilters ? 'block' : 'hidden md:block'}>
            <div className="mb-4">
              <h2 className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Categories</h2>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                <button
                  type="button"
                  onClick={() => handleCategoryClick(null)}
                  className={cn(
                    'flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-center transition',
                    !selectedCategory
                      ? 'border-brand-300 bg-brand-50 text-brand-700 shadow-sm'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-brand-200 hover:bg-slate-50'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-lg transition',
                      !selectedCategory ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'
                    )}
                  >
                    <Grid className="h-4 w-4" />
                  </span>
                  <span className="text-[11px] font-bold">All</span>
                </button>

                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon
                  const isActive = selectedCategory === cat.id
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategoryClick(cat.id)}
                      className={cn(
                        'flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-center transition',
                        isActive
                          ? 'border-brand-300 bg-brand-50 text-brand-700 shadow-sm'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-brand-200 hover:bg-slate-50'
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-8 w-8 items-center justify-center rounded-lg transition',
                          isActive ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-[11px] font-bold leading-tight">{cat.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <h2 className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Semester</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSemester(null)}
                  disabled={selectedCategory !== 'DIPLOMA'}
                  className={cn(
                    'rounded-lg border px-3.5 py-2 text-xs font-bold transition disabled:cursor-not-allowed',
                    !selectedSemester && selectedCategory === 'DIPLOMA'
                      ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                      : selectedCategory === 'DIPLOMA'
                        ? 'border-slate-200 bg-white text-slate-600 hover:border-brand-200 hover:bg-slate-50'
                        : 'border-slate-100 bg-slate-50 text-slate-300'
                  )}
                >
                  All
                </button>
                {SEMESTERS.map((sem) => {
                  const isActive = selectedSemester === sem
                  return (
                    <button
                      key={sem}
                      type="button"
                      onClick={() => setSelectedSemester(sem)}
                      disabled={selectedCategory !== 'DIPLOMA'}
                      className={cn(
                        'rounded-lg border px-3.5 py-2 text-xs font-bold transition disabled:cursor-not-allowed',
                        isActive
                          ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                          : selectedCategory === 'DIPLOMA'
                            ? 'border-slate-200 bg-white text-slate-600 hover:border-brand-200 hover:bg-slate-50'
                            : 'border-slate-100 bg-slate-50 text-slate-300'
                      )}
                    >
                      Sem {sem}
                    </button>
                  )
                })}
              </div>
              {selectedCategory !== 'DIPLOMA' && (
                <p className="mt-2 text-[11px] text-slate-400">Semester filters are available for Diploma courses.</p>
              )}
            </div>
          </div>
        </div>

        {/* Results header */}
        <div className="mb-5 mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700">
              <Grid className="h-3.5 w-3.5" />
              {loading ? 'Loading courses…' : `${visibleCourses.length} course${visibleCourses.length === 1 ? '' : 's'} found`}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              >
                <X className="h-3.5 w-3.5" /> Clear filters
              </button>
            )}
          </div>

          <div className="relative w-full sm:w-auto">
            <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <select
              aria-label="Sort courses"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as typeof sortBy)}
              className="h-10 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-xs font-bold text-slate-600 transition hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-400 sm:w-52"
            >
              <option value="latest">Latest first</option>
              <option value="popular">Most popular</option>
              <option value="price-asc">Price: Low to high</option>
              <option value="price-desc">Price: High to low</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {/* Empty */}
        {!loading && filteredCourses.length === 0 && (
          <div className="card-surface mx-auto max-w-lg">
            <EmptyState
              icon={<SearchX className="h-7 w-7" />}
              title="No courses found"
              description={
                searchQuery
                  ? `No results for “${searchQuery}”. Try a different keyword or clear the filters.`
                  : 'No courses are available in this category yet.'
              }
              action={
                hasActiveFilters ? (
                  <button type="button" onClick={clearFilters} className="btn-primary">
                    Clear filters
                  </button>
                ) : undefined
              }
            />
          </div>
        )}

        {/* Grid */}
        {!loading && filteredCourses.length > 0 && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleCourses.map((course) => {
              const currentCategory = CATEGORIES.find((c) => c.id === course.category)
              const categoryId = course.category || 'DIPLOMA'
              const gradient = CATEGORY_GRADIENTS[categoryId] || CATEGORY_GRADIENTS.DIPLOMA
              const soft = CATEGORY_SOFT[categoryId] || CATEGORY_SOFT.DIPLOMA
              const avatarBg = AVATAR_BG[categoryId] || AVATAR_BG.DIPLOMA

              return (
                <article
                  key={course.id}
                  className="group card-surface flex flex-col overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-card"
                >
                  <div className="relative h-44 overflow-hidden bg-slate-100">
                    {course.thumbnail ? (
                      <SmartImage
                        src={course.thumbnail}
                        alt={course.title}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="transition-transform duration-500 group-hover:scale-[1.04]"
                        fallback={<BookOpen className="h-10 w-10 text-brand-300" />}
                      />
                    ) : (
                      <div className={cn('flex h-full w-full items-center justify-center bg-gradient-to-br', gradient)}>
                        <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-white/30 bg-white/15 backdrop-blur-sm">
                          <span className="text-2xl font-bold text-white">{getInitials(course.instructor?.name)}</span>
                        </div>
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/5 to-transparent" />

                    <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                      <span className="rounded-lg border border-white/15 bg-white/90 px-2.5 py-1 text-[10px] font-bold text-slate-700 backdrop-blur-sm">
                        {currentCategory?.label || course.category}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {course.semester && (
                          <span className="rounded-lg border border-white/15 bg-slate-950/45 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
                            Sem {course.semester}
                          </span>
                        )}
                        <span className="rounded-lg border border-white/15 bg-slate-950/45 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
                          {course.price === 0 ? 'Free' : `৳${course.price}`}
                        </span>
                      </div>
                    </div>

                    <div className="absolute inset-x-3 bottom-3 flex items-center gap-2">
                      <span className={cn('flex h-8 w-8 items-center justify-center rounded-full ring-2 ring-white/40', avatarBg)}>
                        <span className="text-[10px] font-bold text-white">{getInitials(course.instructor?.name)}</span>
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-white">{course.instructor?.name || 'Instructor'}</p>
                        <p className="text-[10px] text-white/70">Instructor</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 transition-colors group-hover:text-brand-700 sm:text-base">
                      {course.title}
                    </h3>

                    {course.description && (
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">{course.description}</p>
                    )}

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div className={cn('flex items-center gap-1.5 rounded-lg p-2.5', soft)}>
                        <Video className="h-4 w-4" />
                        <span className="text-[11px] font-bold">{course._count?.videos || 0} videos</span>
                      </div>
                      <div className={cn('flex items-center gap-1.5 rounded-lg p-2.5', soft)}>
                        <Users className="h-4 w-4" />
                        <span className="text-[11px] font-bold">{course._count?.enrollments || 0} students</span>
                      </div>
                    </div>

                    <div className="mt-4 flex-1" />

                    <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4">
                      <Link
                        href={`/courses/${course.slug}`}
                        className="inline-flex items-center justify-center rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                      >
                        View details
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleEnrollClick(course)}
                        disabled={processing === course.id}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 py-2.5 text-xs font-bold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                      >
                        {processing === course.id ? (
                          <>
                            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                            Sending…
                          </>
                        ) : (
                          <>
                            Enroll <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {!loading && visibleCourses.length > 0 && (
          <p className="mt-8 text-center text-xs font-medium text-slate-400">
            Showing {visibleCourses.length} of {courses.length} courses
          </p>
        )}
      </div>

      {/* Enrollment modal */}
      {isEnrollModalOpen && selectedEnrollCourse && (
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
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">{selectedEnrollCourse.title}</p>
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
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {selectedEnrollCourse.instructor?.name || 'MD MASUM AHMED'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 border-t border-slate-200/70 pt-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
                      <Mail className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium text-slate-400">Email</p>
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {selectedEnrollCourse.instructor?.email || 'polytechniceducationcc@gmail.com'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 border-t border-slate-200/70 pt-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
                      <Phone className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[10px] font-medium text-slate-400">Phone</p>
                      <p className="text-sm font-semibold text-slate-800">
                        {selectedEnrollCourse.instructor?.phone || '01401431745'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
              <button type="button" onClick={() => setIsEnrollModalOpen(false)} className="btn-secondary flex-1">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => requestEnrollment(selectedEnrollCourse.id)}
                disabled={processing === selectedEnrollCourse.id}
                className="btn-primary flex-1"
              >
                {processing === selectedEnrollCourse.id ? 'Sending…' : 'Confirm request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
