'use client'

import Link from 'next/link'
import { AlertTriangle, Home, RefreshCw } from 'lucide-react'

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-[var(--background)] px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-card">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-4 ring-amber-50">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-xl font-extrabold tracking-tight text-slate-900">Something went wrong</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          We hit an unexpected error while loading this page. Try again — if it keeps happening,
          contact the coaching center.
        </p>
        {error.digest && (
          <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-400">
            Ref: {error.digest}
          </p>
        )}
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button type="button" onClick={reset} className="btn-primary flex-1">
            <RefreshCw className="h-4 w-4" /> Try again
          </button>
          <Link href="/" className="btn-secondary flex-1">
            <Home className="h-4 w-4" /> Go home
          </Link>
        </div>
      </div>
    </div>
  )
}
