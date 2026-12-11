'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  ClipboardList,
  GraduationCap,
  Home,
  LayoutDashboard,
  Megaphone,
  PanelLeftClose,
  PanelLeftOpen,
  PlaySquare,
  Settings2,
  ShieldCheck,
  Users,
  UserRound,
  X,
} from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { PROFILE_IMAGE_UPDATED_EVENT } from '@/lib/authEvents'
import Avatar from '@/components/ui/Avatar'
import { cn } from '@/lib/cn'

type IconName =
  | 'home'
  | 'book'
  | 'compass'
  | 'bell'
  | 'megaphone'
  | 'clipboard'
  | 'user'
  | 'settings'
  | 'users'
  | 'courses'
  | 'video'
  | 'check'
  | 'requests'
  | 'shield'
  | 'external'

const ICONS: Record<IconName, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  home: Home,
  book: BookOpen,
  compass: GraduationCap,
  bell: Megaphone,
  megaphone: Megaphone,
  clipboard: ClipboardList,
  user: UserRound,
  settings: Settings2,
  users: Users,
  courses: BookOpen,
  video: PlaySquare,
  check: ShieldCheck,
  requests: ClipboardList,
  shield: ShieldCheck,
  external: ArrowUpRight,
}

type Item = {
  href: string
  label: string
  icon: IconName
  badge?: number
  external?: boolean
}

type Section = { title: string; items: Item[] }

export default function Sidebar() {
  const pathname = usePathname() || '/'
  const [session, setSession] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [isMobileOpen, setIsMobileOpen] = useState(false)

  const loadSession = async () => {
    try {
      const { data } = await authClient.getSession()
      setSession(data)
    } catch {
      setSession(null)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadSession()
    window.addEventListener(PROFILE_IMAGE_UPDATED_EVENT, loadSession)
    return () => window.removeEventListener(PROFILE_IMAGE_UPDATED_EVENT, loadSession)
  }, [])

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsCollapsed(window.localStorage.getItem('pecc.sidebar.collapsed') === '1')
    } catch {
      /* ignore storage errors */
    }
  }, [])

  useEffect(() => {
    const open = () => setIsMobileOpen(true)
    window.addEventListener('pecc:open-sidebar', open)
    return () => window.removeEventListener('pecc:open-sidebar', open)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!session?.user) return
    let alive = true
    async function fetchUnread() {
      try {
        const res = await fetch('/api/notifications?limit=1')
        if (!res.ok) return
        const data = await res.json()
        if (alive) setUnreadCount(data.unreadCount || 0)
      } catch {
        /* ignore */
      }
    }
    fetchUnread()
    const interval = setInterval(fetchUnread, 20000)
    return () => {
      alive = false
      clearInterval(interval)
    }
  }, [session?.user])

  useEffect(() => {
    if (!isMobileOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMobileOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [isMobileOpen])

  const toggleCollapsed = () => {
    setIsCollapsed((current) => {
      const next = !current
      try {
        window.localStorage.setItem('pecc.sidebar.collapsed', next ? '1' : '0')
      } catch {
        /* ignore */
      }
      return next
    })
  }

  const isAdmin = session?.user?.role === 'ADMIN'

  const studentSections: Section[] = [
    {
      title: 'Learning',
      items: [
        { href: '/dashboard', label: 'Overview', icon: 'home' },
        { href: '/dashboard/courses', label: 'My courses', icon: 'book' },
        { href: '/courses', label: 'Browse courses', icon: 'compass', external: true },
        { href: '/dashboard/assignments', label: 'Assignments', icon: 'clipboard' },
      ],
    },
    {
      title: 'Updates',
      items: [
        { href: '/dashboard/notifications', label: 'Notifications', icon: 'bell', badge: unreadCount },
        { href: '/dashboard/notices', label: 'Notices', icon: 'megaphone' },
      ],
    },
    {
      title: 'Account',
      items: [{ href: '/dashboard/profile', label: 'My profile', icon: 'user' }],
    },
  ]

  const adminSections: Section[] = [
    {
      title: 'Overview',
      items: [{ href: '/admin', label: 'Admin overview', icon: 'shield' }],
    },
    {
      title: 'Management',
      items: [
        { href: '/admin/users', label: 'Students & users', icon: 'users' },
        { href: '/admin/courses', label: 'Courses & videos', icon: 'courses' },
        { href: '/admin/enrollments', label: 'Enrollments', icon: 'check' },
        { href: '/admin/notices', label: 'Notices', icon: 'megaphone' },
      ],
    },
    {
      title: 'Account',
      items: [
        { href: '/dashboard/profile', label: 'Admin profile', icon: 'user' },
        { href: '/dashboard', label: 'Student view', icon: 'home' },
      ],
    },
  ]

  const sections = isAdmin ? adminSections : studentSections

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed left-0 top-0 z-[70] flex h-screen w-[280px] flex-col overflow-hidden border-r border-white/5 bg-[#080d1a] text-slate-300 transition-transform duration-300 ease-out md:sticky md:z-40 md:translate-x-0',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full',
          isCollapsed ? 'md:w-[86px]' : 'md:w-[280px]'
        )}
        aria-label="Dashboard navigation"
      >
        <div className="pointer-events-none absolute inset-0 bg-dots opacity-[0.05]" />
        <div className="pointer-events-none absolute -left-16 top-24 h-56 w-56 rounded-full bg-brand-600/20 blur-3xl" />

        {/* Brand */}
        <div className={cn('relative flex items-center border-b border-white/5 px-3.5 py-4', isCollapsed ? 'justify-center' : 'gap-3')}>
          <Link href="/" className="flex items-center gap-3" aria-label="PECC LMS home">
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-600 text-white shadow-lg shadow-brand-900/50">
              <BookOpen className="h-5 w-5" strokeWidth={2.2} />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#080d1a] bg-emerald-400" />
            </span>
            {!isCollapsed && (
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-extrabold tracking-tight text-white">
                  PECC <span className="bg-gradient-to-r from-brand-300 to-cyan-300 bg-clip-text text-transparent">LMS</span>
                </span>
                <span className="mt-0.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  {isAdmin ? (
                    <><ShieldCheck className="h-3 w-3 text-violet-400" /> Admin workspace</>
                  ) : (
                    <><GraduationCap className="h-3 w-3 text-brand-400" /> Student portal</>
                  )}
                </span>
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-slate-400 transition hover:bg-white/10 hover:text-white md:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* User card */}
        {!isLoading && session?.user && !isCollapsed && (
          <div className="relative px-3.5 py-3">
            <Link
              href="/dashboard/profile"
              className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-2.5 transition hover:border-white/10 hover:bg-white/[0.06]"
            >
              <Avatar src={session.user.image} name={session.user.name} size="md" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-bold text-white">{session.user.name || 'User'}</span>
                <span className="block truncate text-[11px] text-slate-500">{session.user.email}</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-500" />
            </Link>
          </div>
        )}

        {/* Navigation */}
        <nav className="relative flex-1 space-y-5 overflow-y-auto px-3 py-3">
          {sections.map((section) => (
            <div key={section.title}>
              {!isCollapsed && (
                <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  {section.title}
                </p>
              )}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = ICONS[item.icon]
                  const active =
                    item.href === '/admin' || item.href === '/dashboard'
                      ? pathname === item.href
                      : pathname === item.href || pathname.startsWith(`${item.href}/`)

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={isCollapsed ? item.label : undefined}
                      className={cn(
                        'group relative flex items-center rounded-xl transition-all duration-200',
                        isCollapsed ? 'justify-center px-2 py-3' : 'gap-3 px-3 py-2.5',
                        active
                          ? 'bg-gradient-to-r from-brand-600/90 to-accent-600/80 text-white shadow-lg shadow-brand-950/40'
                          : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                      )}
                    >
                      <Icon
                        className={cn('h-[18px] w-[18px] shrink-0', active ? 'text-white' : 'text-slate-500 group-hover:text-brand-300')}
                        strokeWidth={2}
                      />
                      {!isCollapsed && (
                        <>
                          <span className="flex-1 truncate text-[13px] font-semibold">{item.label}</span>
                          {typeof item.badge === 'number' && item.badge > 0 && (
                            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                              {item.badge > 9 ? '9+' : item.badge}
                            </span>
                          )}
                          {item.external && <ArrowUpRight className="h-3.5 w-3.5 text-slate-600" />}
                        </>
                      )}
                      {isCollapsed && typeof item.badge === 'number' && item.badge > 0 && (
                        <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
                      )}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}

          {!isCollapsed && !isAdmin && (
            <div className="rounded-2xl border border-white/5 bg-gradient-to-br from-brand-600/20 to-accent-600/10 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-brand-300">Keep going</p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Small, consistent study sessions beat last-minute cramming.
              </p>
              <Link
                href="/courses"
                className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-white hover:text-brand-200"
              >
                Explore courses <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          )}
        </nav>

        {/* Bottom */}
        <div className="relative border-t border-white/5 p-3">
          <button
            type="button"
            onClick={toggleCollapsed}
            className={cn(
              'mb-1 hidden w-full items-center rounded-xl py-2.5 text-slate-500 transition hover:bg-white/[0.06] hover:text-white md:flex',
              isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
            )}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            {!isCollapsed && <span className="text-xs font-semibold">Collapse sidebar</span>}
          </button>
          <Link
            href="/"
            className={cn(
              'flex items-center rounded-xl py-2.5 text-slate-500 transition hover:bg-white/[0.06] hover:text-white',
              isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
            )}
            title={isCollapsed ? 'Back to website' : undefined}
          >
            <ArrowLeft className="h-4 w-4" />
            {!isCollapsed && <span className="text-xs font-semibold">Back to website</span>}
          </Link>
        </div>
      </aside>
    </>
  )
}
