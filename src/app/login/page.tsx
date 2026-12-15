'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { AtSign, Eye, EyeOff, Lock, LogIn } from 'lucide-react'

import { authClient } from '@/lib/auth-client'
import { getSessionShared, invalidateSessionCache } from '@/lib/sessionClient'
import AuthShell from '@/components/auth/AuthShell'

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const normalizedIdentifier = identifier.trim()
      const isEmail = normalizedIdentifier.includes('@')
      let loginError: any = null
      let loggedUser: any = null

      if (isEmail) {
        const result = await authClient.signIn.email({
          email: normalizedIdentifier,
          password,
        })
        loginError = result.error
        loggedUser = (result.data as any)?.user
      } else {
        const result = await authClient.signIn.username({
          username: normalizedIdentifier,
          password,
        })
        loginError = result.error
        loggedUser = (result.data as any)?.user

        if (loginError) {
          const fallbackEmail = `${normalizedIdentifier.toLowerCase()}@coaching.dev`
          const retryResult = await authClient.signIn.email({
            email: fallbackEmail,
            password,
          })
          if (!retryResult.error) {
            loginError = null
            loggedUser = (retryResult.data as any)?.user
          }
        }
      }

      // If login failed and it is one of the reserved admins, attempt seed fallback and retry once
      if (
        loginError &&
        ['admin123', 'mahfuz', 'polytechnic', 'polytechniceducationcc@gmail.com'].includes(
          normalizedIdentifier.toLowerCase()
        )
      ) {
        try {
          await fetch('/api/admin/seed', { method: 'POST' })
          if (isEmail) {
            const retryRes = await authClient.signIn.email({
              email: normalizedIdentifier,
              password,
            })
            if (!retryRes.error) {
              loginError = null
              loggedUser = (retryRes.data as any)?.user
            }
          } else {
            const retryRes = await authClient.signIn.username({
              username: normalizedIdentifier,
              password,
            })
            if (!retryRes.error) {
              loginError = null
              loggedUser = (retryRes.data as any)?.user
            }
          }
        } catch {
          // Keep original error if seed fallback fails
        }
      }

      if (loginError) {
        throw new Error(loginError.message || 'Failed to login')
      }

      // Retrieve user details from response or session
      // The session just changed, so drop any cached lookup first.
      invalidateSessionCache()
      let role = loggedUser?.role
      let isBlocked = loggedUser?.isBlocked

      if (!role) {
        const { data: sessionData } = await getSessionShared()
        role = sessionData?.user?.role
        isBlocked = (sessionData?.user as any)?.isBlocked
      }

      if (isBlocked) {
        await authClient.signOut()
        invalidateSessionCache()
        throw new Error('Your account has been blocked by the admin.')
      }

      toast.success('Login successful! Redirecting…', {
        duration: 2000,
        position: 'top-right',
      })

      const destination = role === 'ADMIN' ? '/admin' : '/dashboard'
      setTimeout(() => {
        router.push(destination)
        router.refresh()
      }, 500)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to login. Please try again.', {
        duration: 5000,
        position: 'top-right',
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to PECC LMS"
      subtitle="Continue your courses, lessons and progress."
      footer={
        <p>
          Don&apos;t have an account?{' '}
          <Link href="/register" className="font-bold text-brand-600 transition hover:text-brand-700">
            Create one for free
          </Link>
        </p>
      }
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="identifier" className="mb-1.5 block text-xs font-bold text-slate-700">
            Username or email
          </label>
          <div className="relative">
            <AtSign className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="identifier"
              name="identifier"
              type="text"
              required
              autoComplete="username"
              className="field !pl-10"
              placeholder="you@example.com or username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="block text-xs font-bold text-slate-700">
              Password
            </label>
            <Link href="/forgot-password" className="text-xs font-semibold text-brand-600 transition hover:text-brand-700">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              className="field !pl-10 !pr-11"
              placeholder="Enter your password"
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

        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
          <input
            id="remember-me"
            name="remember-me"
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-brand-600 accent-brand-600"
          />
          Keep me signed in
        </label>

        <button type="submit" disabled={isLoading} className="btn-primary w-full">
          {isLoading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Signing in…
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" /> Sign in
            </>
          )}
        </button>
      </form>
    </AuthShell>
  )
}
