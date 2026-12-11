import Link from 'next/link'
import { ArrowRight, Compass, Home } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-[var(--background)] px-4 py-16">
      <div className="w-full max-w-lg text-center">
        <p className="text-7xl font-black tracking-tighter text-gradient sm:text-8xl">404</p>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          This page took a wrong turn
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
          The page you are looking for may have moved, or the link might be outdated.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Link href="/" className="btn-primary">
            <Home className="h-4 w-4" /> Back home
          </Link>
          <Link href="/courses" className="btn-secondary">
            <Compass className="h-4 w-4" /> Browse courses <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}
