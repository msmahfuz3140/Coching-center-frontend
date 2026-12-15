'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import DashboardLayout from '@/components/layout/DashboardLayout'
import PageHeader from '@/components/ui/PageHeader'
import StatCard from '@/components/ui/StatCard'
import EmptyState from '@/components/ui/EmptyState'
import { SkeletonList } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import {
  Bell,
  BellRing,
  BookOpen,
  CheckCircle2,
  Film,
  Megaphone,
  RefreshCw,
  XCircle,
} from 'lucide-react'

interface Notification {
  id: string
  type: string
  title: string
  message: string
  isRead: boolean
  createdAt: string
  course: { id: string; title: string; slug: string } | null
}

const TYPE_META: Record<string, { icon: typeof Bell; tone: string }> = {
  notice: { icon: Megaphone, tone: 'bg-amber-50 text-amber-600' },
  video: { icon: Film, tone: 'bg-violet-50 text-violet-600' },
  course_update: { icon: BookOpen, tone: 'bg-brand-50 text-brand-600' },
  enrollment_approved: { icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' },
  enrollment_rejected: { icon: XCircle, tone: 'bg-rose-50 text-rose-600' },
}

function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications?limit=50')
      if (!res.ok) return
      const data = await res.json()
      setNotifications(data.notifications || [])
      setUnreadCount(data.unreadCount || 0)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchNotifications()
    // Notifications are not real-time critical; poll infrequently and skip
    // while the tab is in the background to avoid needless invocations.
    const interval = setInterval(() => {
      if (document.hidden) return
      fetchNotifications()
    }, 60_000)
    const onVisible = () => {
      if (!document.hidden) fetchNotifications()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [fetchNotifications])

  async function markOneRead(id: string) {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
    setUnreadCount((prev) => Math.max(0, prev - 1))
  }

  async function markAllRead() {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAllRead: true }),
    })
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    setUnreadCount(0)
  }

  return (
    <DashboardLayout>
      <div className="space-y-5 sm:space-y-6">
        <PageHeader
          eyebrow="Updates"
          title="Notifications"
          description="Course approvals, new lessons and announcements — all in one feed."
          icon={<BellRing className="h-7 w-7" />}
          actions={
            unreadCount > 0 ? (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:bg-brand-50"
              >
                <CheckCircle2 className="h-4 w-4" /> Mark all read
              </button>
            ) : undefined
          }
          stats={
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
              <Bell className="h-3.5 w-3.5" /> {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
            </span>
          }
        />

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <StatCard label="Total notifications" value={notifications.length} icon={<Bell className="h-5 w-5" />} tone="brand" />
          <StatCard label="Unread" value={unreadCount} icon={<BellRing className="h-5 w-5" />} tone="rose" />
          <StatCard
            label="Read"
            value={Math.max(0, notifications.length - unreadCount)}
            icon={<CheckCircle2 className="h-5 w-5" />}
            tone="emerald"
          />
        </div>

        <div className="card-surface overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Bell className="h-4 w-4 text-brand-500" /> Activity feed
            </div>
            <button
              type="button"
              onClick={fetchNotifications}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-brand-600"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>

          {isLoading ? (
            <div className="p-4">
              <SkeletonList rows={5} />
            </div>
          ) : notifications.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-7 w-7" />}
              title="No notifications yet"
              description="Course updates, new videos and notices will appear here."
            />
          ) : (
            <div className="divide-y divide-slate-50">
              {notifications.map((n) => {
                const meta = TYPE_META[n.type] || TYPE_META.notice
                const Icon = meta.icon
                return (
                  <div
                    key={n.id}
                    onClick={() => !n.isRead && markOneRead(n.id)}
                    className={cn(
                      'flex cursor-pointer items-start gap-3.5 px-5 py-4 transition-colors hover:bg-slate-50',
                      !n.isRead && 'bg-brand-50/40'
                    )}
                  >
                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', meta.tone)}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-sm font-bold', !n.isRead ? 'text-slate-900' : 'text-slate-600')}>{n.title}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-slate-500">{n.message}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] text-slate-400">{timeAgo(n.createdAt)}</span>
                        {n.course && (
                          <>
                            <span className="text-slate-300">·</span>
                            <Link
                              href={`/courses/${n.course.slug}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-[11px] font-bold text-brand-600 transition hover:text-brand-700"
                            >
                              {n.course.title}
                            </Link>
                          </>
                        )}
                      </div>
                    </div>
                    {!n.isRead && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-500" />}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
