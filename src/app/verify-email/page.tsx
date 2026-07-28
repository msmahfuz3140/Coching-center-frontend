'use client'

import { useState, useEffect, useCallback, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import toast from 'react-hot-toast'

function VerifyEmailContent() {
  const [isVerifying, setIsVerifying] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [verified, setVerified] = useState(false)
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)
  const router = useRouter()
  const searchParams = useSearchParams()
  const emailParam = searchParams.get('email')

  // Pre-fill email from query param
  useEffect(() => {
    if (emailParam) {
      setEmail(emailParam)
    }
  }, [emailParam])

  // Cooldown timer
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
        duration: 5000, position: 'top-right',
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
        duration: 5000, position: 'top-right',
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to resend code', {
        duration: 5000, position: 'top-right',
      })
    } finally {
      setIsResending(false)
    }
  }, [email, isResending, resendCooldown])

  if (verified) {
    return (
      <div className="text-center py-12">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Email Verified!</h2>
        <p className="text-gray-600 mb-6">Your email has been verified successfully. Redirecting to login...</p>
        <Link href="/login" className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-indigo-700">
          Continue to Login
        </Link>
      </div>
    )
  }

  return (
    <div className="py-8">
      <div className="text-center mb-8">
        <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Verify Your Email</h2>
        <p className="text-gray-600">Enter your email and the 6-digit verification code</p>
      </div>

      <form className="space-y-5" onSubmit={handleVerify}>
        {/* Email input */}
        <div>
          <label htmlFor="verify-email" className="block text-sm font-medium text-gray-700 mb-2">
            Email Address
          </label>
          <input
            id="verify-email"
            type="email"
            required
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
          />
        </div>

        {/* OTP input */}
        <div>
          <label htmlFor="verify-otp" className="block text-sm font-medium text-gray-700 mb-2">
            Verification Code
          </label>
          <input
            id="verify-otp"
            type="text"
            required
            maxLength={6}
            placeholder="• • • • • •"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="w-full px-3 py-3 border border-gray-300 rounded-lg text-gray-900 text-center text-2xl tracking-[0.5em] font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
          />
        </div>

        {/* Verify button */}
        <button
          type="submit"
          disabled={isVerifying || !email || otp.length !== 6}
          className="w-full flex justify-center py-3 px-4 border border-transparent text-sm font-semibold rounded-lg text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
        >
          {isVerifying ? 'Verifying...' : 'Verify Email'}
        </button>

        {/* Resend code with cooldown */}
        <div className="text-center space-y-2">
          <p className="text-sm text-gray-500">Didn&apos;t receive the code?</p>
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending || resendCooldown > 0 || !email}
            className={`text-sm font-semibold transition-all duration-200 ${
              resendCooldown > 0 || !email
                ? 'text-gray-400 cursor-not-allowed'
                : 'text-blue-600 hover:text-blue-700 hover:underline cursor-pointer'
            }`}
          >
            {isResending ? (
              'Sending...'
            ) : resendCooldown > 0 ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Resend code in {resendCooldown}s
              </span>
            ) : (
              '🔄 Resend Verification Code'
            )}
          </button>
        </div>
      </form>

      <div className="mt-6 text-center space-y-2">
        <Link href="/login" className="text-blue-600 hover:text-blue-500 font-medium text-sm">
          Back to Login
        </Link>
        <span className="text-gray-300 mx-2">|</span>
        <Link href="/register" className="text-blue-600 hover:text-blue-500 font-medium text-sm">
          Create New Account
        </Link>
      </div>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8 md:p-10 border border-gray-100">
        <Suspense fallback={<div className="text-center py-12"><p className="text-gray-600">Loading...</p></div>}>
          <VerifyEmailContent />
        </Suspense>
      </div>
    </div>
  )
}