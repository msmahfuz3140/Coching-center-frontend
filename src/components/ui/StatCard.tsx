import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/cn'

type Tone = 'brand' | 'violet' | 'emerald' | 'amber' | 'rose' | 'slate'

const TONES: Record<Tone, { icon: string; glow: string }> = {
  brand: { icon: 'from-brand-500 to-brand-700', glow: 'bg-brand-500/10' },
  violet: { icon: 'from-violet-500 to-purple-700', glow: 'bg-violet-500/10' },
  emerald: { icon: 'from-emerald-500 to-teal-600', glow: 'bg-emerald-500/10' },
  amber: { icon: 'from-amber-500 to-orange-600', glow: 'bg-amber-500/10' },
  rose: { icon: 'from-rose-500 to-red-600', glow: 'bg-rose-500/10' },
  slate: { icon: 'from-slate-600 to-slate-800', glow: 'bg-slate-500/10' },
}

type StatCardProps = {
  label: string
  value: string | number
  icon: ReactNode
  tone?: Tone
  href?: string
  hint?: string
  className?: string
}

/** Compact KPI card with an optional link and hover lift. */
export default function StatCard({ label, value, icon, tone = 'brand', href, hint, className }: StatCardProps) {
  const palette = TONES[tone]

  const content = (
    <>
      <div className={cn('relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md', palette.icon)}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-2xl font-extrabold leading-none tracking-tight text-slate-900">{value}</p>
        <p className="mt-1.5 truncate text-xs font-medium text-slate-500">{label}</p>
        {hint && <p className="mt-0.5 truncate text-[11px] text-slate-400">{hint}</p>}
      </div>
      {href && (
        <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-brand-500" />
      )}
      <span className={cn('pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl', palette.glow)} />
    </>
  )

  const base = cn(
    'group card-surface relative flex items-center gap-4 overflow-hidden p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card',
    className
  )

  if (href) {
    return (
      <Link href={href} className={base}>
        {content}
      </Link>
    )
  }

  return <div className={base}>{content}</div>
}
