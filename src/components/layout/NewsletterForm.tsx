'use client'

import { useState } from 'react'
import toast from 'react-hot-toast'
import { ArrowRight, Mail } from 'lucide-react'

export default function NewsletterForm() {
  const [email, setEmail] = useState('')
  const [subscribing, setSubscribing] = useState(false)

  const handleSubscribe = (event: React.FormEvent) => {
    event.preventDefault()
    if (!email.trim()) return
    setSubscribing(true)
    // No newsletter provider is wired up yet; confirm locally instead of
    // pretending a backend subscription succeeded.
    window.setTimeout(() => {
      setSubscribing(false)
      setEmail('')
      toast.success('Thanks! We will keep you posted about new courses.')
    }, 450)
  }

  return (
    <form onSubmit={handleSubscribe} className="flex w-full max-w-md flex-col gap-2 sm:flex-row">
      <div className="relative flex-1">
        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-brand-400/60 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          aria-label="Email address"
        />
      </div>
      <button
        type="submit"
        disabled={subscribing}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 transition hover:bg-brand-50 disabled:opacity-60"
      >
        {subscribing ? 'Subscribing…' : 'Subscribe'}
        {!subscribing && <ArrowRight className="h-4 w-4" />}
      </button>
    </form>
  )
}
