'use client'

import { usePathname } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import InstallAppBanner from '@/components/pwa/InstallAppBanner'

const AUTH_ROUTES = ['/login', '/register', '/forgot-password', '/verify-email']

/**
 * Chooses the right chrome for each area of the app.
 *
 * - /dashboard and /admin render their own dashboard shell (sidebar + top bar),
 *   so the public navbar/footer must not be duplicated there.
 * - Auth pages use a focused, full-screen layout.
 * - Everything else gets the marketing navbar, page offset and footer.
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/'
  const isWorkspace = pathname.startsWith('/dashboard') || pathname.startsWith('/admin')
  const isAuth = AUTH_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))

  if (isWorkspace || isAuth) {
    return <div className="flex min-h-screen flex-col">{children}</div>
  }

  return (
    <>
      <InstallAppBanner />
      <Navbar />
      <main className="site-main flex-1 pt-16 md:pt-20">{children}</main>
      <Footer />
    </>
  )
}
