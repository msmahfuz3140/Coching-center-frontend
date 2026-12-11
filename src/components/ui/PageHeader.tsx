import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type PageHeaderProps = {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
  stats?: ReactNode
  icon?: ReactNode
  className?: string
}

/**
 * Premium gradient page header shared by management screens.
 */
export default function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  stats,
  icon,
  className,
}: PageHeaderProps) {
  return (
    <section
      className={cn(
        'relative overflow-hidden rounded-2xl border border-white/10 text-white shadow-[0_24px_60px_-30px_rgba(15,23,42,.75)] sm:rounded-3xl',
        className
      )}
      style={{ background: 'linear-gradient(120deg, #0b1220 0%, #14245c 46%, #3b2fb8 100%)' }}
    >
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.12]" />
      <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 left-10 h-64 w-64 rounded-full bg-violet-500/25 blur-3xl" />

      <div className="relative flex flex-col gap-6 px-5 py-6 sm:px-8 sm:py-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          {icon && (
            <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white backdrop-blur-sm sm:flex">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            {eyebrow && (
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-200">
                {eyebrow}
              </p>
            )}
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
            {description && (
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-300">{description}</p>
            )}
            {stats && <div className="mt-5 flex flex-wrap gap-2.5">{stats}</div>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
    </section>
  )
}
