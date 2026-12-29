'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  BookOpen,
  ChevronDown,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { getSessionShared, invalidateSessionCache } from '@/lib/sessionClient'
import { invalidateEnrollments } from '@/lib/enrollmentClient'
import { invalidateSubjectVideoCache } from '@/lib/subjectCache'
import NotificationBell from '@/components/NotificationBell'
import { PROFILE_IMAGE_UPDATED_EVENT } from '@/lib/authEvents'
import Avatar from '@/components/ui/Avatar'
import { cn } from '@/lib/cn'

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/courses', label: 'Courses' },
  { href: '/features', label: 'Features' },
  { href: '/about', label: 'About' },
]

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [session, setSession] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [scrolled, setScrolled] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname() || '/'
  const userMenuRef = useRef<HTMLDivElement>(null)

  const loadSession = async () => {
    try {
      const { data } = await getSessionShared()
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
    const handleScroll = () => setScrolled(window.scrollY > 12)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener(PROFILE_IMAGE_UPDATED_EVENT, loadSession)
    }
  }, [pathname])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMenuOpen(false)
    setUserMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!isMenuOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [isMenuOpen])

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false)
      }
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
    setUserMenuOpen(false)
    router.push('/')
    router.refresh()
  }

  const isLoggedIn = !!session?.user
  const isAdmin = session?.user?.role === 'ADMIN'

  return (
    <>
      <header
        className={cn(
          'site-header fixed inset-x-0 top-0 z-50 transition-all duration-300',
          scrolled
            ? 'border-b border-slate-200/70 bg-white/85 shadow-[0_10px_40px_-24px_rgba(15,23,42,.45)] backdrop-blur-xl'
            : 'border-b border-transparent bg-white/70 backdrop-blur-md'
        )}
      >
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 md:h-20 lg:px-8">
          {/* Brand */}
          <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-label="PECC LMS home">
            <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 via-brand-700 to-accent-600 text-white shadow-[0_12px_26px_-12px_rgba(36,80,230,.8)] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-[1.03] md:h-11 md:w-11">
              <BookOpen className="h-5 w-5 md:h-[22px] md:w-[22px]" strokeWidth={2.2} />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-400" />
            </span>
            <span className="leading-none">
              <span className="block text-[17px] font-extrabold tracking-tight text-slate-900 md:text-lg">
                PECC <span className="text-gradient">LMS</span>
              </span>
              <span className="mt-1 hidden text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 sm:block">
                Polytechnic Education
              </span>
            </span>
          </Link>

          {/* Desktop navigation */}
          <div className="hidden items-center rounded-full border border-slate-200/70 bg-slate-50/70 p-1 md:flex">
            {NAV_LINKS.map((link) => {
              const active = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href)
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'relative rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-200',
                    active ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-brand-700'
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
          </div>

          {/* Desktop auth actions */}
          <div className="hidden items-center gap-2.5 md:flex">
            {isLoading ? (
              <div className="flex items-center gap-2.5" aria-hidden="true">
                <div className="skeleton h-9 w-24 rounded-xl" />
                <div className="skeleton h-9 w-28 rounded-xl" />
              </div>
            ) : isLoggedIn ? (
              <>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2 text-xs font-bold text-violet-700 transition hover:border-violet-300 hover:bg-violet-100"
                  >
                    <ShieldCheck className="h-4 w-4" /> Admin
                  </Link>
                )}
                <NotificationBell />
                <div className="relative" ref={userMenuRef}>
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((open) => !open)}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-2.5 text-sm font-semibold text-slate-700 transition hover:border-brand-200 hover:bg-brand-50/60"
                    aria-expanded={userMenuOpen}
                    aria-haspopup="menu"
                  >
                    <Avatar src={session?.user?.image} name={session?.user?.name} size="sm" />
                    <span className="hidden max-w-[110px] truncate lg:inline">
                      {session?.user?.name?.split(' ')[0] || 'Account'}
                    </span>
                    <ChevronDown className={cn('h-3.5 w-3.5 text-slate-400 transition-transform', userMenuOpen && 'rotate-180')} />
                  </button>

                  {userMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-100 bg-white p-1.5 shadow-2xl animate-scale-in"
                    >
                      <div className="px-3 py-2.5">
                        <p className="truncate text-sm font-bold text-slate-900">{session?.user?.name || 'Student'}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-400">{session?.user?.email}</p>
                        {isAdmin && (
                          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-700">
                            <ShieldCheck className="h-3 w-3" /> Administrator
                          </span>
                        )}
                      </div>
                      <div className="my-1 h-px bg-slate-100" />
                      {isAdmin && (
                        <MenuLink href="/admin" icon={<ShieldCheck className="h-4 w-4" />}>
                          Admin panel
                        </MenuLink>
                      )}
                      <MenuLink href="/dashboard" icon={<LayoutDashboard className="h-4 w-4" />}>
                        Dashboard
                      </MenuLink>
                      <MenuLink href="/dashboard/profile" icon={<User className="h-4 w-4" />}>
                        My profile
                      </MenuLink>
                      <MenuLink href="/courses" icon={<Compass className="h-4 w-4" />}>
                        Browse courses
                      </MenuLink>
                      <div className="my-1 h-px bg-slate-100" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" /> Sign out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  Sign in
                </Link>
                <Link href="/register" className="btn-primary !px-5 !py-2.5">
                  <Sparkles className="h-4 w-4" /> Get started
                </Link>
              </>
            )}
          </div>

          {/* Mobile trigger */}
          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition active:scale-95 md:hidden"
            aria-label="Open menu"
            aria-expanded={isMenuOpen}
          >
            <Menu className="h-5 w-5" />
          </button>
        </nav>
      </header>

      {/* Mobile drawer */}
      <div
        className={cn(
          'fixed inset-0 z-[60] md:hidden',
          isMenuOpen ? 'pointer-events-auto' : 'pointer-events-none'
        )}
        aria-hidden={!isMenuOpen}
      >
        <div
          className={cn(
            'absolute inset-0 bg-slate-950/50 backdrop-blur-sm transition-opacity duration-300',
            isMenuOpen ? 'opacity-100' : 'opacity-0'
          )}
          onClick={() => setIsMenuOpen(false)}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className={cn(
            'absolute right-0 top-0 flex h-full w-[88%] max-w-sm flex-col bg-white shadow-2xl transition-transform duration-300 ease-out',
            isMenuOpen ? 'translate-x-0' : 'translate-x-full'
          )}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <Link href="/" className="flex items-center gap-2.5" onClick={() => setIsMenuOpen(false)}>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-600 text-white">
                <BookOpen className="h-5 w-5" />
              </span>
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                PECC <span className="text-gradient">LMS</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setIsMenuOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
              aria-label="Close menu"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-5">
            {isLoggedIn && (
              <div className="mb-5 flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3">
                <Avatar src={session?.user?.image} name={session?.user?.name} size="lg" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{session?.user?.name || 'Student'}</p>
                  <p className="truncate text-xs text-slate-500">{session?.user?.email}</p>
                </div>
              </div>
            )}

            <p className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Navigate</p>
            <div className="mt-2 space-y-1">
              {NAV_LINKS.map((link) => {
                const active = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href)
                return (
                  <MobileLink key={link.href} href={link.href} active={active}>
                    {link.label}
                  </MobileLink>
                )
              })}
            </div>

            <div className="my-5 h-px bg-slate-100" />

            {isLoggedIn ? (
              <div className="space-y-1">
                <p className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Account</p>
                {isAdmin && (
                  <MobileLink href="/admin" active={pathname.startsWith('/admin')}>
                    Admin panel
                  </MobileLink>
                )}
                <MobileLink href="/dashboard" active={pathname.startsWith('/dashboard')}>
                  Dashboard
                </MobileLink>
                <MobileLink href="/dashboard/profile" active={pathname.startsWith('/dashboard/profile')}>
                  My profile
                </MobileLink>
                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
                  <span className="text-sm font-semibold text-slate-700">Notifications</span>
                  <NotificationBell />
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 py-3 text-sm font-bold text-red-600"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <Link
                  href="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className="btn-secondary w-full"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setIsMenuOpen(false)}
                  className="btn-primary w-full"
                >
                  <Sparkles className="h-4 w-4" /> Create free account
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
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

function MobileLink({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        'flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold transition',
        active ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-50'
      )}
    >
      {children}
      <span className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-brand-500' : 'bg-transparent')} />
    </Link>
  )
}
