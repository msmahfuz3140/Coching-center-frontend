'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  ChevronDown,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { getSessionShared, invalidateSessionCache } from '@/lib/sessionClient'
import { invalidateEnrollments } from '@/lib/enrollmentClient'
import { invalidateSubjectVideoCache } from '@/lib/subjectCache'
import NotificationBell from '@/components/NotificationBell'
import Avatar from '@/components/ui/Avatar'
import { PROFILE_IMAGE_UPDATED_EVENT } from '@/lib/authEvents'
import { cn } from '@/lib/cn'
import toast from 'react-hot-toast'

const TITLES: Record<string, string> = {
  '/dashboard': 'Overview',
  '/dashboard/courses': 'My courses',
  '/dashboard/assignments': 'Assignments',
  '/dashboard/notifications': 'Notifications',
  '/dashboard/notices': 'Notices',
  '/dashboard/profile': 'Profile',
  '/admin': 'Admin overview',
  '/admin/users': 'Students & users',
  '/admin/courses': 'Courses & videos',
  '/admin/enrollments': 'Enrollments',
  '/admin/notices': 'Notices',
}

export default function DashboardTopBar() {
  const [session, setSession] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [menuOpen, setMenuOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname() || ''
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const loadSession = async () => {
      try {
        const { data } = await getSessionShared()
        if (data?.user && (data.user as any).isBlocked) {
          await authClient.signOut()
          toast.error('Your account has been blocked by the admin.')
          router.push('/login')
          router.refresh()
          return
        }
        setSession(data)
      } catch {
        setSession(null)
      } finally {
        setIsLoading(false)
      }
    }
    void loadSession()
    window.addEventListener(PROFILE_IMAGE_UPDATED_EVENT, loadSession)
    return () => window.removeEventListener(PROFILE_IMAGE_UPDATED_EVENT, loadSession)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const handleLogout = async () => {
    await authClient.signOut()
    invalidateSessionCache()
    invalidateEnrollments()
    invalidateSubjectVideoCache()
    setSession(null)
    router.push('/')
    router.refresh()
  }

  const isAdmin = session?.user?.role === 'ADMIN'
  const isAdminArea = pathname.startsWith('/admin')
  const title = TITLES[pathname] || (isAdminArea ? 'Admin' : 'Dashboard')

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('pecc:open-sidebar'))}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition active:scale-95 md:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
              <Link href={isAdminArea ? '/admin' : '/dashboard'} className="transition hover:text-brand-600">
                {isAdminArea ? 'Admin' : 'Dashboard'}
              </Link>
              {pathname !== (isAdminArea ? '/admin' : '/dashboard') && (
                <>
                  <span className="text-slate-300">/</span>
                  <span className="truncate text-slate-500">{title}</span>
                </>
              )}
            </div>
            <h1 className="truncate text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">{title}</h1>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <Link
            href="/"
            className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-brand-200 hover:text-brand-700 sm:flex"
          >
            <ExternalLink className="h-3.5 w-3.5" /> View site
          </Link>

          <NotificationBell />

          {isLoading ? (
            <div className="skeleton h-9 w-9 rounded-full" aria-hidden="true" />
          ) : session?.user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-2 transition hover:border-brand-200 hover:bg-brand-50/50"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <Avatar src={session.user.image} name={session.user.name} size="sm" />
                <span className="hidden max-w-[110px] truncate text-xs font-bold text-slate-700 lg:inline">
                  {session.user.name?.split(' ')[0] || 'Account'}
                </span>
                <ChevronDown className={cn('hidden h-3.5 w-3.5 text-slate-400 transition-transform sm:block', menuOpen && 'rotate-180')} />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-100 bg-white p-1.5 shadow-2xl animate-scale-in"
                >
                  <div className="px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-slate-900">{session.user.name || 'User'}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-400">{session.user.email}</p>
                  </div>
                  <div className="my-1 h-px bg-slate-100" />
                  {isAdmin && isAdminArea && (
                    <MenuLink href="/dashboard" icon={<LayoutDashboard className="h-4 w-4" />}>
                      Student view
                    </MenuLink>
                  )}
                  {isAdmin && !isAdminArea && (
                    <MenuLink href="/admin" icon={<ShieldCheck className="h-4 w-4" />}>
                      Admin panel
                    </MenuLink>
                  )}
                  <MenuLink href="/dashboard/profile" icon={<UserRound className="h-4 w-4" />}>
                    My profile
                  </MenuLink>
                  <div className="my-1 h-px bg-slate-100" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="btn-primary !px-4 !py-2 text-xs">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}

function MenuLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      role="menuitem"
      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
    >
      <span className="text-slate-400">{icon}</span>
      {children}
    </Link>
  )
}
