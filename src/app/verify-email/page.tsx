'use client'

import { useState, useEffect, useCallback, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import toast from 'react-hot-toast'
import { CheckCircle2, Mail, RefreshCw, ShieldCheck } from 'lucide-react'

import AuthShell from '@/components/auth/AuthShell'

function VerifyEmailContent() {
  const [isVerifying, setIsVerifying] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [verified, setVerified] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const emailParam = searchParams.get('email')
  const [email, setEmail] = useState(emailParam || '')
  const [otp, setOtp] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [resendCooldown])

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || otp.length !== 6) return
    setIsVerifying(true)
    try {
      const response = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
      })
      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Verification failed')
      }
      setVerified(true)
      toast.success('Email verified successfully!', { duration: 3000, position: 'top-right' })
      setTimeout(() => router.push('/login'), 2000)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Verification failed', {
        duration: 5000,
        position: 'top-right',
      })
    } finally {
      setIsVerifying(false)
    }
  }

  const handleResend = useCallback(async () => {
    if (!email || isResending || resendCooldown > 0) return
    setIsResending(true)
    try {
      const response = await fetch('/api/auth/resend-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to resend code')
      }
      setResendCooldown(60)
      toast.success('Verification code sent! Check your email inbox & spam folder.', {
        duration: 5000,
        position: 'top-right',
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to resend code', {
        duration: 5000,
        position: 'top-right',
      })
    } finally {
      setIsResending(false)
    }
  }, [email, isResending, resendCooldown])

  if (verified) {
    return (
      <div className="py-6 text-center">
        <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-8 w-8" />
        </span>
        <h2 className="text-xl font-extrabold text-slate-900">Email verified</h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Your account is active. Redirecting you to sign in…
        </p>
        <Link href="/login" className="btn-primary mt-6 w-full">
          Continue to login
        </Link>
      </div>
    )
  }

  return (
    <form className="space-y-5" onSubmit={handleVerify}>
      <div className="flex items-start gap-3 rounded-xl border border-brand-100 bg-brand-50 p-3.5">
        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        <p className="text-xs leading-relaxed text-brand-800">
          Enter your email and the 6-digit code from your inbox. Check spam or promotions if it has not arrived.
        </p>
      </div>

      <div>
        <label htmlFor="verify-email" className="mb-1.5 block text-xs font-bold text-slate-700">
          Email address
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="verify-email"
            type="email"
            required
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field !pl-10"
          />
        </div>
      </div>

      <div>
        <label htmlFor="verify-otp" className="mb-1.5 block text-xs font-bold text-slate-700">
          Verification code
        </label>
        <input
          id="verify-otp"
          type="text"
          required
          maxLength={6}
          placeholder="••••••"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          className="field text-center text-2xl font-bold tracking-[0.5em]"
          inputMode="numeric"
        />
      </div>

      <button type="submit" disabled={isVerifying || !email || otp.length !== 6} className="btn-primary w-full">
        {isVerifying ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            Verifying…
          </>
        ) : (
          <>
            <ShieldCheck className="h-4 w-4" /> Verify email
          </>
        )}
      </button>

      <div className="space-y-1.5 text-center">
        <p className="text-xs text-slate-500">Didn&apos;t receive the code?</p>
        <button
          type="button"
          onClick={handleResend}
          disabled={isResending || resendCooldown > 0 || !email}
          className={`inline-flex items-center gap-1.5 text-xs font-bold transition ${
            resendCooldown > 0 || !email ? 'cursor-not-allowed text-slate-400' : 'text-brand-600 hover:text-brand-700'
          }`}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isResending ? 'animate-spin' : ''}`} />
          {isResending ? 'Sending…' : resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend verification code'}
        </button>
      </div>

      <div className="flex items-center justify-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
        <Link href="/login" className="font-semibold text-brand-600 transition hover:text-brand-700">
          Back to login
        </Link>
        <span className="text-slate-300">|</span>
        <Link href="/register" className="font-semibold text-brand-600 transition hover:text-brand-700">
          Create an account
        </Link>
      </div>
    </form>
  )
}

export default function VerifyEmailPage() {
  return (
    <AuthShell
      eyebrow="One last step"
      title="Verify your email"
      subtitle="Confirm your email address to unlock your PECC LMS account."
    >
      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-11 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-11 animate-pulse rounded-xl bg-slate-100" />
          </div>
        }
      >
        <VerifyEmailContent />
      </Suspense>
    </AuthShell>
  )
}
