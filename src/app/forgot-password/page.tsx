'use client'

import { useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { ArrowLeft, AtSign, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react'

import AuthShell from '@/components/auth/AuthShell'

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('')
  const [targetEmail, setTargetEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [step, setStep] = useState<'email' | 'reset'>('email')
  const [isLoading, setIsLoading] = useState(false)

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!identifier.trim()) {
      toast.error('Please enter your email, phone number, or username.')
      return
    }
    setIsLoading(true)

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identifier.trim() }),
      })
      const result = await response.json()
      if (!response.ok && !result.success) {
        throw new Error(result.message || 'Failed to send reset code')
      }
      if (result.email) {
        setTargetEmail(result.email)
      }
      setStep('reset')
      toast.success(result.message || 'If that account exists, a reset code has been sent. Check your inbox and spam folder.', {
        duration: 6000,
        position: 'top-right',
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to send reset code', {
        duration: 5000,
        position: 'top-right',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!otp.trim() || !password) {
      toast.error('Please enter the OTP code and new password.')
      return
    }
    setIsLoading(true)

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: targetEmail || identifier.trim(),
          otp: otp.trim(),
          password,
        }),
      })
      const result = await response.json()
      if (!response.ok && !result.success) {
        throw new Error(result.message || 'Failed to reset password')
      }
      toast.success('Password reset successfully. You can sign in now.', { duration: 4000, position: 'top-right' })
      window.location.href = '/login'
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to reset password', { duration: 5000, position: 'top-right' })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Account recovery"
      title={step === 'email' ? 'Reset your password' : 'Choose a new password'}
      subtitle={
        step === 'email'
          ? 'Enter your email, phone number, or username to recover your account.'
          : 'Enter the 6-digit verification code we sent you and your new password.'
      }
      footer={
        <p>
          Remembered it?{' '}
          <Link href="/login" className="font-bold text-brand-600 transition hover:text-brand-700">
            Back to sign in
          </Link>
        </p>
      }
    >
      {step === 'email' ? (
        <form className="space-y-5" onSubmit={handleSendCode}>
          <div>
            <label htmlFor="identifier" className="mb-1.5 block text-xs font-bold text-slate-700">
              Email / phone / username
            </label>
            <div className="relative">
              <AtSign className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="field !pl-10"
                placeholder="you@example.com or 017xxxxxxxx"
                autoComplete="username"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400">
              Use the email, phone number or username you registered with.
            </p>
          </div>

          <button type="submit" disabled={isLoading} className="btn-primary w-full">
            {isLoading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Sending code…
              </>
            ) : (
              <>
                <Mail className="h-4 w-4" /> Send reset code
              </>
            )}
          </button>
        </form>
      ) : (
        <form className="space-y-5" onSubmit={handleResetPassword}>
          {targetEmail && (
            <div className="flex items-start gap-3 rounded-xl border border-brand-100 bg-brand-50 p-3.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              <p className="text-xs leading-relaxed text-brand-800">
                Reset code sent for <span className="font-bold">{targetEmail}</span>. Check your inbox and spam folder.
              </p>
            </div>
          )}

          <div>
            <label htmlFor="otp" className="mb-1.5 block text-xs font-bold text-slate-700">
              6-digit reset code
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="otp"
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                className="field !pl-10 text-center text-lg font-bold tracking-[0.4em]"
                placeholder="123456"
                autoFocus
                inputMode="numeric"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-bold text-slate-700">
              New password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field !pl-10 !pr-11"
                placeholder="At least 6 characters"
                autoComplete="new-password"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 transition hover:text-slate-600"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={isLoading} className="btn-primary w-full">
            {isLoading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Resetting password…
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" /> Reset password
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setStep('email')}
            className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Use a different account
          </button>
        </form>
      )}
    </AuthShell>
  )
}
