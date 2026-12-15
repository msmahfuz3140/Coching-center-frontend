'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { getSessionShared } from '@/lib/sessionClient'
import DashboardLayout from '@/components/layout/DashboardLayout'
import toast from 'react-hot-toast'
import PageHeader from '@/components/ui/PageHeader'
import StatCard from '@/components/ui/StatCard'
import EmptyState from '@/components/ui/EmptyState'
import { Skeleton, SkeletonList } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import {
  AlertTriangle,
  BookOpen,
  Clock3,
  Globe2,
  Megaphone,
  Pin,
  Search,
  UserRound,
} from 'lucide-react'

interface Notice {
  id: string
  title: string
  content: string
  priority: string
  createdAt: string
  author: { id: string; name: string | null }
  course: { id: string; title: string; slug: string } | null
}

type FilterType = 'all' | 'general' | string

const PRIORITY: Record<
  string,
  { badge: string; border: string; dot: string; label: string; icon: typeof Megaphone }
> = {
  low: { badge: 'bg-slate-100 text-slate-600', border: 'border-l-slate-300', dot: 'bg-slate-400', label: 'Low', icon: Pin },
  normal: { badge: 'bg-brand-50 text-brand-700', border: 'border-l-brand-400', dot: 'bg-brand-500', label: 'Normal', icon: Megaphone },
  high: { badge: 'bg-amber-50 text-amber-700', border: 'border-l-amber-400', dot: 'bg-amber-500', label: 'High', icon: AlertTriangle },
  urgent: { badge: 'bg-rose-50 text-rose-700', border: 'border-l-rose-500', dot: 'bg-rose-500', label: 'Urgent', icon: AlertTriangle },
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${Math.max(1, mins)}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function StudentNoticesPage() {
  const [notices, setNotices] = useState<Notice[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filter, setFilter] = useState<FilterType>('all')
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    async function init() {
      try {
        const { data } = await getSessionShared()
        if (!data) {
          router.push('/login')
          return
        }

        const res = await fetch('/api/notices')
        const d = await res.json()
        if (d.success) setNotices(d.notices)
        else toast.error(d.error || 'Failed to load notices')
      } catch (e) {
        console.error(e)
        toast.error('Failed to load notices')
      } finally {
        setIsLoading(false)
      }
    }
    init()
  }, [router])

  const uniqueCourses = useMemo(
    () => Array.from(new Map(notices.filter((n) => n.course).map((n) => [n.course!.id, n.course!])).values()),
    [notices]
  )

  const filtered = useMemo(
    () =>
      notices
        .filter((n) => {
          if (filter === 'general') return !n.course
          if (filter !== 'all') return n.course?.id === filter
          return true
        })
        .filter(
          (n) =>
            n.title.toLowerCase().includes(search.toLowerCase()) ||
            n.content.toLowerCase().includes(search.toLowerCase())
        ),
    [notices, filter, search]
  )

  const urgentCount = notices.filter((n) => n.priority === 'urgent').length
  const highCount = notices.filter((n) => n.priority === 'high').length
  const generalCount = notices.filter((n) => !n.course).length

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-5 sm:space-y-6">
          <Skeleton className="h-40 rounded-3xl" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-20 rounded-2xl" />
          <SkeletonList rows={4} />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-5 sm:space-y-6">
        <PageHeader
          eyebrow="Announcements"
          title="Notice board"
          description="Stay up to date with exam schedules, class changes and important course announcements."
          icon={<Megaphone className="h-7 w-7" />}
          stats={
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-200">
                <Megaphone className="h-3.5 w-3.5" /> {notices.length} notices
              </span>
              {urgentCount > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1 text-[11px] font-semibold text-rose-200">
                  <AlertTriangle className="h-3.5 w-3.5" /> {urgentCount} urgent
                </span>
              )}
            </>
          }
        />

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="All notices" value={notices.length} icon={<Megaphone className="h-5 w-5" />} tone="brand" />
          <StatCard label="Urgent" value={urgentCount} icon={<AlertTriangle className="h-5 w-5" />} tone="rose" />
          <StatCard label="High priority" value={highCount} icon={<AlertTriangle className="h-5 w-5" />} tone="amber" />
          <StatCard label="General" value={generalCount} icon={<Globe2 className="h-5 w-5" />} tone="violet" />
        </div>

        <div className="card-surface space-y-3 p-4 sm:p-5">
          <div className="hide-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
            {[
              { id: 'all', label: 'All', count: notices.length },
              { id: 'general', label: 'General', count: generalCount },
              ...uniqueCourses.map((c) => ({
                id: c.id,
                label: c.title,
                count: notices.filter((n) => n.course?.id === c.id).length,
              })),
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  'inline-flex max-w-[220px] shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition',
                  filter === tab.id ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                <span className="truncate">{tab.label}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                    filter === tab.id ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                  )}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Search notices by title or content…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="field !pl-10"
              aria-label="Search notices"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="card-surface">
            <EmptyState
              icon={<Megaphone className="h-7 w-7" />}
              title="No notices found"
              description={search ? `No results for “${search}”. Try a different keyword.` : 'No announcements available at this time.'}
            />
          </div>
        ) : (
          <div className="space-y-3.5">
            {filtered.map((notice) => {
              const meta = PRIORITY[notice.priority] || PRIORITY.normal
              const Icon = meta.icon
              const isExpanded = expanded === notice.id
              return (
                <article
                  key={notice.id}
                  className={cn('card-surface border-l-4 p-5 transition hover:shadow-card sm:p-6', meta.border)}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold', meta.badge)}>
                      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} /> {meta.label}
                    </span>
                    {notice.course ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-[10px] font-semibold text-violet-700">
                        <BookOpen className="h-3 w-3" /> {notice.course.title}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-500">
                        <Globe2 className="h-3 w-3" /> General
                      </span>
                    )}
                    <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock3 className="h-3 w-3" /> {timeAgo(notice.createdAt)}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold leading-snug text-slate-900 sm:text-lg">{notice.title}</h3>
                  <p className={cn('mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-600', !isExpanded && 'line-clamp-3')}>
                    {notice.content}
                  </p>

                  {notice.content.length > 200 && (
                    <button
                      type="button"
                      onClick={() => setExpanded(isExpanded ? null : notice.id)}
                      className="mt-2 text-xs font-bold text-brand-600 transition hover:text-brand-700"
                    >
                      {isExpanded ? 'Show less' : 'Read more'}
                    </button>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <UserRound className="h-3 w-3" /> Posted by
                      <span className="font-semibold text-slate-600">{notice.author.name || 'Admin'}</span>
                    </span>
                    <span>·</span>
                    <span>{formatDate(notice.createdAt)}</span>
                    <Icon className="ml-auto h-3.5 w-3.5 text-slate-300" />
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
