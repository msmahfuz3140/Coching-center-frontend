'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
  UserPlus,
  UserRound,
} from 'lucide-react'

import AuthShell from '@/components/auth/AuthShell'

export default function RegisterPage() {
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [verificationEmail, setVerificationEmail] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isOtpStep, setIsOtpStep] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [emailFailed, setEmailFailed] = useState(false)
  const router = useRouter()

  // Cooldown timer for resend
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

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setEmailFailed(false)

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, username }),
      })

      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to create account')
      }

      setVerificationEmail(result.email)
      setIsOtpStep(true)

      if (result.emailFailed) {
        setEmailFailed(true)
        setResendCooldown(5)
        toast.error('Account created but email failed to send. Please try "Resend code" below.', {
          duration: 6000,
          position: 'top-right',
        })
      } else {
        setResendCooldown(60)
        toast.success('Verification code sent! Check your inbox and spam folder.', {
          duration: 5000,
          position: 'top-right',
        })
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create account. Please try again.', {
        duration: 5000,
        position: 'top-right',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const response = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: verificationEmail, otp }),
      })

      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Verification failed')
      }

      toast.success('Email verified successfully! You can sign in now.', {
        duration: 3000,
        position: 'top-right',
      })
      setTimeout(() => router.push('/login'), 1200)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Verification failed', {
        duration: 5000,
        position: 'top-right',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleResend = useCallback(async () => {
    if (resendCooldown > 0 || isLoading) return
    setIsLoading(true)
    setEmailFailed(false)
    try {
      const response = await fetch('/api/auth/resend-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: verificationEmail }),
      })
      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to resend code')
      }
      setResendCooldown(60)
      toast.success('A fresh verification code has been sent! Check your inbox and spam folder.', {
        duration: 5000,
        position: 'top-right',
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to resend code. Please try again.', {
        duration: 5000,
        position: 'top-right',
      })
    } finally {
      setIsLoading(false)
    }
  }, [resendCooldown, isLoading, verificationEmail])

  return (
    <AuthShell
      eyebrow={isOtpStep ? 'One last step' : 'Get started'}
      title={isOtpStep ? 'Verify your email' : 'Create your account'}
      subtitle={
        isOtpStep
          ? 'Enter the 6-digit code we sent to your inbox to activate your account.'
          : 'Join PECC LMS and start learning with expert-led polytechnic courses.'
      }
      footer={
        <p>
          Already have an account?{' '}
          <Link href="/login" className="font-bold text-brand-600 transition hover:text-brand-700">
            Sign in
          </Link>
        </p>
      }
    >
      {isOtpStep ? (
        <form className="space-y-5" onSubmit={handleVerify}>
          <div
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm ${
              emailFailed ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-brand-100 bg-brand-50 text-brand-800'
            }`}
          >
            {emailFailed ? (
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            ) : (
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
            )}
            <div>
              <p className="font-bold">
                {emailFailed ? 'Email sending failed' : `Code sent to ${verificationEmail}`}
              </p>
              <p className="mt-1 text-xs leading-relaxed">
                {emailFailed
                  ? `Your account for ${verificationEmail} was created. Click "Resend code" below to receive a fresh verification code.`
                  : 'Enter the 6-digit code from your email. If you do not see it, check your spam or promotions folder.'}
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="otp" className="mb-1.5 block text-xs font-bold text-slate-700">
              Verification code
            </label>
            <input
              id="otp"
              name="otp"
              type="text"
              required
              inputMode="numeric"
              maxLength={6}
              className="field text-center text-2xl font-bold tracking-[0.5em]"
              placeholder="••••••"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </div>

          <button type="submit" disabled={isLoading || otp.length !== 6} className="btn-primary w-full">
            {isLoading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Verifying…
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" /> Verify account
              </>
            )}
          </button>

          <div className="space-y-2 text-center">
            <p className="text-xs text-slate-500">Didn&apos;t receive the code?</p>
            <button
              type="button"
              onClick={handleResend}
              disabled={isLoading || resendCooldown > 0}
              className={`inline-flex items-center gap-1.5 text-xs font-bold transition ${
                resendCooldown > 0 ? 'cursor-not-allowed text-slate-400' : 'text-brand-600 hover:text-brand-700'
              }`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resendCooldown > 0 ? '' : 'transition group-hover:rotate-90'}`} />
              {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend code'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsOtpStep(false)
              setOtp('')
              setEmailFailed(false)
            }}
            className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to registration
          </button>
        </form>
      ) : (
        <form className="space-y-4" onSubmit={handleRegister}>
          <div>
            <label htmlFor="name" className="mb-1.5 block text-xs font-bold text-slate-700">
              Full name
            </label>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="name"
                name="name"
                type="text"
                required
                autoComplete="name"
                className="field !pl-10"
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="username" className="mb-1.5 block text-xs font-bold text-slate-700">
              Username
            </label>
            <div className="relative">
              <AtSign className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="username"
                name="username"
                type="text"
                required
                autoComplete="username"
                className="field !pl-10"
                placeholder="e.g. john_doe123"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-bold text-slate-700">
              Email address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                className="field !pl-10"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-bold text-slate-700">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                className="field !pl-10 !pr-11"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-600">
            <input
              id="terms"
              name="terms"
              type="checkbox"
              required
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-brand-600"
            />
            <span>
              I agree to the <span className="font-semibold text-slate-700">Terms of Service</span> and{' '}
              <span className="font-semibold text-slate-700">Privacy Policy</span>.
            </span>
          </label>

          <button type="submit" disabled={isLoading} className="btn-primary w-full">
            {isLoading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Creating account…
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" /> Create account
              </>
            )}
          </button>
        </form>
      )}
    </AuthShell>
  )
}
