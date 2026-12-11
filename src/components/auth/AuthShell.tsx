import Link from 'next/link'
import { BookOpen, CheckCircle2, GraduationCap, PlayCircle, ShieldCheck, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'

type AuthShellProps = {
  eyebrow: string
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

const highlights = [
  { icon: PlayCircle, title: 'On-demand video lessons', text: 'Subject-wise folders with free previews.' },
  { icon: CheckCircle2, title: 'Progress tracking', text: 'Pick up exactly where you left off.' },
  { icon: ShieldCheck, title: 'Approved access only', text: 'Enrollment reviewed by your instructor.' },
]

/**
 * Split-screen authentication layout shared by login and register.
 * Left: premium brand story. Right: focused form card.
 */
export default function AuthShell({ eyebrow, title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="relative flex min-h-screen flex-col bg-[var(--background)] lg:flex-row">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-slate-950 text-white lg:flex lg:w-[46%] lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
        <div className="pointer-events-none absolute -right-28 -top-28 h-80 w-80 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-accent-600/30 blur-3xl" />

        <Link href="/" className="relative flex items-center gap-3" aria-label="PECC LMS home">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-600 shadow-lg shadow-brand-950/50">
            <BookOpen className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <span>
            <span className="block text-base font-extrabold tracking-tight">
              PECC <span className="bg-gradient-to-r from-brand-300 to-cyan-300 bg-clip-text text-transparent">LMS</span>
            </span>
            <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Polytechnic Education
            </span>
          </span>
        </Link>

        <div className="relative max-w-md py-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-brand-200">
            <Sparkles className="h-3.5 w-3.5" /> Learn without limits
          </span>
          <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight xl:text-4xl">
            A calmer, smarter way to study polytechnic courses.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Expert-led lessons, organised subjects and a dashboard that keeps every course, notice and notification in one
            place.
          </p>

          <div className="mt-8 space-y-4">
            {highlights.map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-brand-300">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="text-xs text-slate-400">{item.text}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="relative flex items-center gap-2 text-xs text-slate-500">
          <GraduationCap className="h-4 w-4" />
          Trusted by polytechnic students across Bangladesh
        </div>
      </aside>

      {/* Form panel */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6 lg:px-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-center lg:hidden">
            <Link href="/" className="flex items-center gap-2.5" aria-label="PECC LMS home">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-600 text-white shadow-md">
                <BookOpen className="h-5 w-5" strokeWidth={2.2} />
              </span>
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                PECC <span className="text-gradient">LMS</span>
              </span>
            </Link>
          </div>

          <div className="card-surface p-6 sm:p-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-600">{eyebrow}</p>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">{title}</h1>
            <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>

            <div className="mt-6">{children}</div>
          </div>

          {footer && <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>}

          <p className="mt-8 text-center text-xs text-slate-400">
            By continuing you agree to our{' '}
            <span className="font-semibold text-slate-500">Terms of Service</span> and{' '}
            <span className="font-semibold text-slate-500">Privacy Policy</span>.
          </p>
        </div>
      </main>
    </div>
  )
}
