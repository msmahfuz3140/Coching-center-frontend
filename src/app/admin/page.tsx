'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getSessionShared } from '@/lib/sessionClient'
import DashboardLayout from '@/components/layout/DashboardLayout'
import PageHeader from '@/components/ui/PageHeader'
import StatCard from '@/components/ui/StatCard'
import Avatar from '@/components/ui/Avatar'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Film,
  GraduationCap,
  Megaphone,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserRound,
  Users,
} from 'lucide-react'

interface AdminStats {
  totalUsers: number
  totalCourses: number
  totalEnrollments: number
  approvedEnrollments: number
  pendingEnrollments: number
  rejectedEnrollments: number
}

interface SessionUser {
  id: string
  name?: string | null
  email?: string
  role?: string
  image?: string | null
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function AdminDashboard() {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState<AdminStats | null>(null)
  const router = useRouter()

  useEffect(() => {
    const init = async () => {
      try {
        const { data } = await getSessionShared()
        if (!data) {
          router.push('/login')
          return
        }
        if ((data.user as { role?: string } | undefined)?.role !== 'ADMIN') {
          router.push('/dashboard')
          return
        }
        setUser(data.user as SessionUser)

        const res = await fetch('/api/admin/stats')
        const json = await res.json()
        if (json.success) setStats(json.stats)
      } catch (error) {
        console.error(error)
      } finally {
        setIsLoading(false)
      }
    }
    init()
  }, [router])

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="rounded-3xl bg-slate-900 p-8">
            <Skeleton className="h-4 w-36 bg-white/10" />
            <Skeleton className="mt-4 h-10 w-72 bg-white/10" />
            <Skeleton className="mt-3 h-4 w-96 max-w-full bg-white/10" />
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
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <div className="card-surface p-6">
              <Skeleton className="h-5 w-40" />
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 rounded-xl" />
                ))}
              </div>
            </div>
            <div className="card-surface p-6">
              <Skeleton className="h-5 w-32" />
              <div className="mt-5 space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 rounded-lg" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const statCards = [
    {
      label: 'Total users',
      value: stats?.totalUsers ?? 0,
      icon: <Users className="h-5 w-5" />,
      tone: 'brand' as const,
      href: '/admin/users',
      hint: 'Students & staff',
    },
    {
      label: 'Total courses',
      value: stats?.totalCourses ?? 0,
      icon: <BookOpen className="h-5 w-5" />,
      tone: 'violet' as const,
      href: '/admin/courses',
      hint: 'Published catalog',
    },
    {
      label: 'Active enrollments',
      value: stats?.approvedEnrollments ?? 0,
      icon: <CheckCircle2 className="h-5 w-5" />,
      tone: 'emerald' as const,
      href: '/admin/enrollments',
      hint: 'Approved access',
    },
    {
      label: 'Pending requests',
      value: stats?.pendingEnrollments ?? 0,
      icon: <Clock3 className="h-5 w-5" />,
      tone: 'amber' as const,
      href: '/admin/requests',
      hint: (stats?.pendingEnrollments ?? 0) > 0 ? 'Needs review' : 'Nothing waiting',
    },
  ]

  const quickActions = [
    { href: '/admin/users', icon: Users, label: 'Manage users', desc: 'Block, unblock or remove students', tone: 'bg-brand-50 text-brand-600' },
    { href: '/admin/courses', icon: BookOpen, label: 'Manage courses', desc: 'Create, edit and publish courses', tone: 'bg-violet-50 text-violet-600' },
    { href: '/admin/enrollments', icon: CheckCircle2, label: 'Enrollments', desc: 'Approve, reject and track requests', tone: 'bg-emerald-50 text-emerald-600' },
    { href: '/admin/notices', icon: Megaphone, label: 'Notices', desc: 'Create and manage announcements', tone: 'bg-amber-50 text-amber-600' },
    { href: '/admin/courses-manage', icon: Film, label: 'Course videos', desc: 'Upload and organise lessons', tone: 'bg-rose-50 text-rose-600' },
    { href: '/dashboard/profile', icon: UserRound, label: 'Admin profile', desc: 'Manage your account', tone: 'bg-slate-100 text-slate-600' },
  ]

  const enrollmentBreakdown = [
    { label: 'Approved', value: stats?.approvedEnrollments ?? 0, color: 'bg-emerald-500', text: 'text-emerald-700' },
    { label: 'Pending', value: stats?.pendingEnrollments ?? 0, color: 'bg-amber-500', text: 'text-amber-700' },
    { label: 'Rejected', value: stats?.rejectedEnrollments ?? 0, color: 'bg-rose-500', text: 'text-rose-700' },
  ]

  const total = (stats?.totalEnrollments ?? 0) || 1
  const approvalRate = Math.round(((stats?.approvedEnrollments ?? 0) / total) * 100)

  const summaryRows = [
    { label: 'Total students', value: stats?.totalUsers ?? 0, icon: Users },
    { label: 'Published courses', value: stats?.totalCourses ?? 0, icon: BookOpen },
    { label: 'Total enrollments', value: stats?.totalEnrollments ?? 0, icon: ClipboardList },
    { label: 'Active enrollments', value: stats?.approvedEnrollments ?? 0, icon: CheckCircle2 },
    { label: 'Pending reviews', value: stats?.pendingEnrollments ?? 0, icon: Clock3 },
  ]

  return (
    <DashboardLayout>
      <div className="space-y-5 sm:space-y-6">
        <PageHeader
          eyebrow="Admin control center"
          title={`${getGreeting()}, ${user?.name?.split(' ')[0] || 'Admin'}`}
          description="Review enrollment requests, keep the catalog fresh and stay on top of the coaching center from one calm workspace."
          icon={<ShieldCheck className="h-7 w-7" />}
          actions={
            <>
              <Link
                href="/admin/enrollments"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:bg-brand-50"
              >
                <ClipboardList className="h-4 w-4" /> Review requests
                {(stats?.pendingEnrollments ?? 0) > 0 && (
                  <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    {stats?.pendingEnrollments}
                  </span>
                )}
              </Link>
              <Link
                href="/admin/courses"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <Plus className="h-4 w-4" /> New course
              </Link>
            </>
          }
          stats={
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <Avatar src={user?.image} name={user?.name} size="xs" className="ring-0" />
                {user?.email}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                <TrendingUp className="h-3.5 w-3.5" /> {approvalRate}% approval rate
              </span>
            </>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => (
            <StatCard key={stat.label} {...stat} />
          ))}
        </div>

        {(stats?.pendingEnrollments ?? 0) > 0 && (
          <div className="flex flex-col gap-4 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Clock3 className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-amber-900">
                  {stats?.pendingEnrollments} enrollment request{stats?.pendingEnrollments === 1 ? '' : 's'} pending
                </h3>
                <p className="mt-0.5 text-xs text-amber-700">Students are waiting for approval. Review them to unlock course access.</p>
              </div>
            </div>
            <Link
              href="/admin/enrollments"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700"
            >
              Review now <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[1fr_340px] xl:grid-cols-[1fr_380px]">
          <div className="space-y-5">
            <section className="card-surface p-5 sm:p-6">
              <div className="mb-5">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Sparkles className="h-4.5 w-4.5 text-amber-500" /> Quick actions
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">Jump to any management section</p>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {quickActions.map((action) => (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="group flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-brand-200 hover:bg-brand-50/40"
                  >
                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', action.tone)}>
                      <action.icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-slate-800">{action.label}</span>
                      <span className="mt-0.5 block truncate text-[11px] text-slate-400">{action.desc}</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500" />
                  </Link>
                ))}
              </div>
            </section>

            <section className="card-surface p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <BarChart3 className="h-4.5 w-4.5 text-brand-600" /> Enrollment overview
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">Total: {stats?.totalEnrollments ?? 0} requests</p>
                </div>
                <Link href="/admin/enrollments" className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-700">
                  Manage <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mb-5 flex h-24 items-end gap-3">
                {enrollmentBreakdown.map((item) => {
                  const pct = Math.round((item.value / total) * 100)
                  return (
                    <div key={item.label} className="flex flex-1 flex-col items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-700">{item.value}</span>
                      <div className="flex w-full flex-1 items-end">
                        <div
                          className={cn('w-full rounded-t-lg transition-all', item.color)}
                          style={{ height: `${Math.max(pct, 4)}%`, minHeight: 6 }}
                        />
                      </div>
                      <span className="text-[11px] text-slate-500">{item.label}</span>
                    </div>
                  )
                })}
              </div>

              <div className="space-y-2.5">
                {enrollmentBreakdown.map((item) => {
                  const pct = total > 0 ? Math.round((item.value / total) * 100) : 0
                  return (
                    <div key={item.label} className="flex items-center gap-3">
                      <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', item.color)} />
                      <span className="text-xs text-slate-600">{item.label}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div className={cn('h-full rounded-full transition-all', item.color)} style={{ width: `${pct}%` }} />
                      </div>
                      <span className={cn('w-9 text-right text-[11px] font-bold tabular-nums', item.text)}>{pct}%</span>
                    </div>
                  )
                })}
              </div>
            </section>
          </div>

          <div className="space-y-5">
            <section className="card-surface p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <GraduationCap className="h-4.5 w-4.5 text-brand-600" /> Platform summary
              </h2>
              <div className="mt-4 divide-y divide-slate-100">
                {summaryRows.map((row) => (
                  <div key={row.label} className="flex items-center justify-between py-2.5">
                    <span className="flex items-center gap-2 text-xs text-slate-500">
                      <row.icon className="h-3.5 w-3.5 text-slate-400" /> {row.label}
                    </span>
                    <span className="text-xs font-bold tabular-nums text-slate-800">{row.value}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-[#1a1b4b] to-brand-900 p-5 text-white sm:p-6">
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-violet-500/25 blur-2xl" />
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <ShieldCheck className="h-5 w-5 text-brand-200" />
              </span>
              <h3 className="mt-3 text-base font-bold">Admin pro tips</h3>
              <ul className="mt-2.5 space-y-2">
                {[
                  'Review pending enrollments regularly.',
                  'Post notices to keep students informed.',
                  'Add videos to maximise course value.',
                ].map((tip) => (
                  <li key={tip} className="flex items-start gap-2 text-xs leading-relaxed text-slate-300">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" /> {tip}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex gap-2">
                <Link href="/admin/enrollments" className="flex-1 rounded-xl bg-white/10 py-2 text-center text-xs font-bold text-white transition hover:bg-white/20">
                  Enrollments
                </Link>
                <Link href="/admin/notices" className="flex-1 rounded-xl bg-white/10 py-2 text-center text-xs font-bold text-white transition hover:bg-white/20">
                  Post notice
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
