'use client'

import { BadgeCheck, HelpCircle, ShieldOff, Trash2 } from 'lucide-react'
import { cn } from '@/lib/cn'

interface ConfirmModalProps {
  isOpen: boolean
  title: string
  message: string
  confirmLabel?: string
  confirmColor?: 'red' | 'amber' | 'emerald' | 'indigo'
  isLoading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

const COLOR_MAP = {
  red: {
    btn: 'bg-red-600 hover:bg-red-700',
    icon: 'bg-red-50 text-red-600 ring-red-100',
    header: 'text-slate-900',
    Icon: Trash2,
  },
  amber: {
    btn: 'bg-amber-600 hover:bg-amber-700',
    icon: 'bg-amber-50 text-amber-600 ring-amber-100',
    header: 'text-slate-900',
    Icon: ShieldOff,
  },
  emerald: {
    btn: 'bg-emerald-600 hover:bg-emerald-700',
    icon: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    header: 'text-slate-900',
    Icon: BadgeCheck,
  },
  indigo: {
    btn: 'bg-indigo-600 hover:bg-indigo-700',
    icon: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
    header: 'text-slate-900',
    Icon: HelpCircle,
  },
}

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  confirmColor = 'red',
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!isOpen) return null

  const colors = COLOR_MAP[confirmColor]
  const Icon = colors.Icon

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isLoading) onCancel()
      }}
    >
      <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm animate-fade-in" aria-hidden="true" />
      <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl animate-scale-in">
        <div className="px-6 pb-4 pt-7 text-center">
          <div className={cn('mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ring-4', colors.icon)}>
            <Icon className="h-6 w-6" />
          </div>
          <h3 id="confirm-modal-title" className={cn('mb-2 text-lg font-bold', colors.header)}>{title}</h3>
          <p className="text-sm leading-relaxed text-slate-500">{message}</p>
        </div>

        <div className="mt-2 flex gap-3 px-6 pb-6">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={cn('flex-1 rounded-xl py-2.5 text-sm font-semibold text-white shadow-sm transition disabled:opacity-50', colors.btn)}
          >
            {isLoading ? (
              <span className="inline-flex items-center gap-2">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Processing…
              </span>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
