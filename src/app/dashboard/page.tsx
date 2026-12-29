'use client'

import { useState, useEffect, useMemo, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { getSessionShared } from '@/lib/sessionClient'
import { fetchEnrollments, EnrollmentAuthError } from '@/lib/enrollmentClient'
import {
  getNotificationsState,
  subscribeNotifications,
} from '@/lib/notificationsClient'
import StatCard from '@/components/ui/StatCard'
import EmptyState from '@/components/ui/EmptyState'
import Avatar from '@/components/ui/Avatar'
import { Skeleton, SkeletonList } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Compass,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  PlayCircle,
  Sparkles,
  UserRound,
} from 'lucide-react'

interface Notice {
  id: string
  title: string
  content: string
  priority: string
  createdAt: string
  course: { id: string; title: string } | null
}

interface Enrollment {
  id: string
  status: string
  progress: number
  enrolledAt: string
  course: {
    id: string
    title: string
    category: string
    thumbnail?: string | null
  }
}

interface SessionUser {
  id: string
  name?: string | null
  email?: string
  role?: string
  image?: string | null
}

const priorityConfig: Record<string, { color: string; dot: string; label: string }> = {
  low: { color: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', label: 'Low' },
  normal: { color: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500', label: 'Normal' },
  high: { color: 'bg-orange-50 text-orange-700', dot: 'bg-orange-500', label: 'High' },
  urgent: { color: 'bg-red-50 text-red-700', dot: 'bg-red-500', label: 'Urgent' },
}

const categoryLabels: Record<string, string> = {
  DIPLOMA: 'Diploma',
  DUET_TECH: 'DUET Tech',
  DUET_NON_TECH: 'DUET Non-Tech',
  SSC_9_10: 'SSC 9-10',
  POLYTECHNIC_ADMISSION: 'Polytechnic',
  REFERRED_BATCH: 'Referred',
}

const NOTIFICATION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  video: PlayCircle,
  notice: Megaphone,
  course_update: BookOpen,
  enrollment_approved: CheckCircle2,
  enrollment_rejected: ClipboardList,
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<SessionUser | null>(null)
  const [notices, setNotices] = useState<Notice[]>([])
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // The navbar bell and sidebar already poll the shared notification store, so
  // this page reads from it instead of issuing a duplicate request.
  const {
    notifications,
    unreadCount,
    loaded: notificationsLoaded,
  } = useSyncExternalStore(
    subscribeNotifications,
    getNotificationsState,
    getNotificationsState
  )

  useEffect(() => {
    async function init() {
      try {
        const { data } = await getSessionShared()
        if (!data) {
          router.push('/login')
          return
        }
        setUser(data.user as SessionUser)

        const [noticeRes, enrollmentsData] = await Promise.all([
          fetch('/api/notices?limit=4'),
          fetchEnrollments(),
        ])
        const noticeData = await noticeRes.json()

        if (noticeData.success) setNotices(noticeData.notices.slice(0, 4))
        setEnrollments(enrollmentsData as Enrollment[])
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

  const approvedEnrollments = useMemo(
    () => enrollments.filter((e) => e.status === 'APPROVED'),
    [enrollments]
  )
  const pendingCount = useMemo(
    () => enrollments.filter((e) => e.status === 'PENDING').length,
    [enrollments]
  )
  const activeCourses = approvedEnrollments.slice(0, 4)

  const averageProgress = approvedEnrollments.length
    ? Math.round(
        approvedEnrollments.reduce((sum, item) => sum + (item.progress || 0), 0) /
          approvedEnrollments.length
      )
    : 0

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="relative overflow-hidden rounded-3xl bg-slate-900 p-8">
            <Skeleton className="h-4 w-40 bg-white/10" />
            <Skeleton className="mt-4 h-10 w-72 bg-white/10" />
            <Skeleton className="mt-3 h-4 w-96 max-w-full bg-white/10" />
            <div className="mt-6 flex gap-3">
              <Skeleton className="h-10 w-32 rounded-xl bg-white/10" />
              <Skeleton className="h-10 w-32 rounded-xl bg-white/10" />
            </div>
          </div>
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
          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="card-surface p-6">
              <Skeleton className="h-5 w-40" />
              <div className="mt-5">
                <SkeletonList rows={3} />
              </div>
            </div>
            <div className="card-surface p-6">
              <Skeleton className="h-5 w-32" />
              <div className="mt-5 space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 rounded-xl" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const stats = [
    {
      label: 'Enrolled courses',
      value: approvedEnrollments.length,
      icon: <BookOpen className="h-5 w-5" />,
      tone: 'brand' as const,
      href: '/dashboard/courses',
      hint: `${averageProgress}% average progress`,
    },
    {
      label: 'Pending requests',
      value: pendingCount,
      icon: <Clock3 className="h-5 w-5" />,
      tone: 'amber' as const,
      href: '/dashboard/courses',
      hint: pendingCount ? 'Awaiting admin approval' : 'Nothing waiting',
    },
    {
      label: 'Unread updates',
      value: unreadCount,
      icon: <Bell className="h-5 w-5" />,
      tone: 'violet' as const,
      href: '/dashboard/notifications',
      hint: unreadCount ? 'Unread notifications' : 'All caught up',
    },
    {
      label: 'Recent notices',
      value: notices.length,
      icon: <Megaphone className="h-5 w-5" />,
      tone: 'rose' as const,
      href: '/dashboard/notices',
      hint: 'Latest announcements',
    },
  ]

  const quickActions = [
    { href: '/dashboard/courses', icon: BookOpen, label: 'My courses', desc: 'Continue learning', tone: 'text-brand-600 bg-brand-50' },
    { href: '/dashboard/notifications', icon: Bell, label: 'Notifications', desc: unreadCount ? `${unreadCount} unread` : 'All caught up', tone: 'text-violet-600 bg-violet-50' },
    { href: '/dashboard/assignments', icon: ClipboardList, label: 'Assignments', desc: 'Check pending tasks', tone: 'text-emerald-600 bg-emerald-50' },
    { href: '/dashboard/notices', icon: Megaphone, label: 'Notices', desc: 'View announcements', tone: 'text-amber-600 bg-amber-50' },
    { href: '/courses', icon: Compass, label: 'Browse courses', desc: 'Explore & enroll', tone: 'text-cyan-600 bg-cyan-50' },
    { href: '/dashboard/profile', icon: UserRound, label: 'My profile', desc: 'Account settings', tone: 'text-slate-600 bg-slate-100' },
  ]

  return (
    <DashboardLayout>
      <div className="space-y-5 sm:space-y-6">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-2xl border border-white/10 text-white shadow-[0_24px_60px_-30px_rgba(15,23,42,.75)] sm:rounded-3xl">
          <div className="absolute inset-0 bg-[#0b1220]" />
          <div className="absolute inset-0 bg-grid opacity-[0.1]" />
          <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="absolute -bottom-28 left-10 h-64 w-64 rounded-full bg-violet-500/25 blur-3xl" />

          <div className="relative flex flex-col gap-6 px-5 py-6 sm:px-8 sm:py-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <Link href="/dashboard/profile" className="shrink-0">
                <Avatar src={user?.image} name={user?.name} size="xl" className="ring-2 ring-white/30" />
              </Link>
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-200">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {getGreeting()} · {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                </p>
                <h1 className="mt-1.5 truncate text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {user?.name || 'Student'}
                </h1>
                <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-300">
                  {approvedEnrollments.length
                    ? `You are ${averageProgress}% through your enrolled courses. Keep the streak going.`
                    : 'Browse the catalog and send your first enrollment request to get started.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                    <GraduationCap className="h-3.5 w-3.5 text-brand-300" /> Student portal
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" /> {averageProgress}% overall progress
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row lg:shrink-0">
              <Link href="/courses" className="btn-primary !px-5 !py-2.5">
                <Compass className="h-4 w-4" /> Browse courses
              </Link>
              <Link
                href="/dashboard/courses"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-white/25 hover:bg-white/10"
              >
                <PlayCircle className="h-4 w-4" /> Continue learning
              </Link>
            </div>
          </div>
        </section>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <StatCard key={stat.label} {...stat} />
          ))}
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
          <div className="space-y-5">
            {/* Active courses */}
            <section className="card-surface p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <LayoutDashboard className="h-4.5 w-4.5 text-brand-600" /> Active courses
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">Pick up where you left off</p>
                </div>
                <Link
                  href="/dashboard/courses"
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-brand-600 transition hover:text-brand-700"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {activeCourses.length === 0 ? (
                <EmptyState
                  icon={<BookOpen className="h-7 w-7" />}
                  title="No approved courses yet"
                  description="Browse the catalog and send an enrollment request. Once approved, your courses appear here."
                  action={
                    <Link href="/courses" className="btn-primary !px-5 !py-2.5">
                      Explore courses <ArrowRight className="h-4 w-4" />
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {activeCourses.map((enrollment) => (
                    <Link
                      key={enrollment.id}
                      href="/dashboard/courses"
                      className="group flex items-center gap-3.5 rounded-xl border border-slate-100 p-3 transition hover:border-brand-200 hover:bg-brand-50/40 sm:p-4"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-500 to-accent-600 text-sm font-bold text-white shadow-sm sm:h-12 sm:w-12">
                        {enrollment.course.thumbnail ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={enrollment.course.thumbnail}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          categoryLabels[enrollment.course.category]?.[0] || 'C'
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900 transition group-hover:text-brand-700">
                          {enrollment.course.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {categoryLabels[enrollment.course.category] || enrollment.course.category} · Enrolled{' '}
                          {formatDate(enrollment.enrolledAt)}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent-500 transition-all"
                              style={{ width: `${enrollment.progress || 0}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-bold tabular-nums text-slate-500">
                            {enrollment.progress || 0}%
                          </span>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500" />
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Notifications */}
            <section className="card-surface p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <Bell className="h-4.5 w-4.5 text-violet-600" /> Recent notifications
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {unreadCount > 0 ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}` : 'Latest course updates'}
                  </p>
                </div>
                <Link
                  href="/dashboard/notifications"
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-brand-600 transition hover:text-brand-700"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {!notificationsLoaded ? (
                <div className="space-y-2">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="skeleton h-[68px] w-full rounded-xl" />
                  ))}
                </div>
              ) : notifications.length === 0 ? (
                <EmptyState
                  icon={<Bell className="h-7 w-7" />}
                  title="No notifications yet"
                  description="New videos, notices and enrollment updates will appear here."
                />
              ) : (
                <div className="space-y-2">
                  {notifications.map((notification) => {
                    const Icon = NOTIFICATION_ICONS[notification.type] || Bell
                    return (
                      <Link
                        key={notification.id}
                        href="/dashboard/notifications"
                        className={cn(
                          'flex items-start gap-3 rounded-xl border p-3 transition sm:p-3.5',
                          !notification.isRead
                            ? 'border-brand-100 bg-brand-50/50 hover:bg-brand-50'
                            : 'border-slate-100 bg-slate-50/60 hover:border-slate-200 hover:bg-slate-50'
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                            !notification.isRead ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-500'
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cn('block text-xs font-bold', !notification.isRead ? 'text-slate-900' : 'text-slate-600')}>
                            {notification.title}
                          </span>
                          <span className="mt-0.5 line-clamp-2 block text-[11px] leading-relaxed text-slate-500">
                            {notification.message}
                          </span>
                        </span>
                        {!notification.isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />}
                      </Link>
                    )
                  })}
                </div>
              )}
            </section>
          </div>

          <div className="space-y-5">
            {/* Quick actions */}
            <section className="card-surface p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Sparkles className="h-4.5 w-4.5 text-amber-500" /> Quick actions
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">Jump to any section</p>
              <div className="mt-4 space-y-2">
                {quickActions.map((action) => (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="group flex items-center gap-3 rounded-xl border border-slate-100 p-2.5 transition hover:border-brand-200 hover:bg-brand-50/40"
                  >
                    <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', action.tone)}>
                      <action.icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold text-slate-800">{action.label}</span>
                      <span className="block text-[11px] text-slate-400">{action.desc}</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500" />
                  </Link>
                ))}
              </div>
            </section>

            {/* Notices */}
            <section className="card-surface p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Megaphone className="h-4.5 w-4.5 text-amber-600" /> Notices
                </h2>
                <Link href="/dashboard/notices" className="text-[11px] font-bold text-brand-600 hover:text-brand-700">
                  See all
                </Link>
              </div>
              {notices.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-500">
                  No notices have been posted yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {notices.map((notice) => {
                    const cfg = priorityConfig[notice.priority] || priorityConfig.normal
                    return (
                      <div key={notice.id} className="rounded-xl border border-slate-100 p-3">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-bold',
                            cfg.color
                          )}
                        >
                          <span className={cn('h-1.5 w-1.5 rounded-full', cfg.dot)} /> {cfg.label}
                        </span>
                        <p className="mt-1.5 text-xs font-bold leading-snug text-slate-800">{notice.title}</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {notice.course ? notice.course.title : 'General'} · {formatDate(notice.createdAt)}
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            {/* Focus card */}
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-[#14245c] to-brand-800 p-5 text-white sm:p-6">
              <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-cyan-400/20 blur-2xl" />
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <Sparkles className="h-5 w-5 text-amber-300" />
              </span>
              <h3 className="mt-3 text-base font-bold">Stay consistent</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                Small, regular study sessions beat last-minute cramming. Ten focused minutes a day adds up fast.
              </p>
              <Link href="/courses" className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-200 hover:text-white">
                Explore courses <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
