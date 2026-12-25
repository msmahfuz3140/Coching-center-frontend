'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import {
  CheckCircle2,
  Download,
  MonitorSmartphone,
  MoreVertical,
  Plus,
  Share,
  Smartphone,
  X,
} from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
  prompt: () => Promise<void>
}

declare global {
  interface Window {
    __peccInstallPrompt?: BeforeInstallPromptEvent | null
    __peccSwRegistered?: boolean
  }
}

const INSTALLED_KEY = 'pecc-pwa-installed'
const DISMISSED_KEY = 'pecc-pwa-dismissed'
const DISMISS_TTL_MS = 3 * 24 * 60 * 60 * 1000 // 3 days
const BANNER_DELAY_MS = 900

type Platform = 'ios' | 'android' | 'desktop'

function detectPlatform(): Platform {
  const ua = navigator.userAgent
  if (/iphone|ipad|ipod/i.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)) {
    return 'ios'
  }
  if (/android/i.test(ua)) return 'android'
  return 'desktop'
}

function isStandaloneMode() {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    nav.standalone === true
  )
}

/**
 * Site-wide "Install app" banner with PWA registration.
 *
 * Rendered only on public pages (see AppShell). It:
 *  - registers the service worker in production,
 *  - appears at the top of the site shortly after landing,
 *  - triggers the browser's native install dialog when available,
 *  - shows clear step-by-step instructions on browsers without a native
 *    prompt (iOS Safari, Firefox, etc.),
 *  - hides itself once installed, when already running as an installed app,
 *    or after the visitor dismisses it (snoozed for 3 days).
 */
export default function InstallAppBanner() {
  const [visible, setVisible] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [platform, setPlatform] = useState<Platform>('desktop')
  const [isPrompting, setIsPrompting] = useState(false)
  const promptEventRef = useRef<BeforeInstallPromptEvent | null>(null)
  const bannerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Register the service worker in production (dev HMR should stay untouched).
    if (
      process.env.NODE_ENV === 'production' &&
      'serviceWorker' in navigator &&
      !window.__peccSwRegistered
    ) {
      window.__peccSwRegistered = true
      const register = () => {
        navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
          window.__peccSwRegistered = false
        })
      }
      if (document.readyState === 'complete') register()
      else window.addEventListener('load', register, { once: true })
    }

    if (isStandaloneMode()) return

    try {
      if (localStorage.getItem(INSTALLED_KEY) === '1') return
      const dismissedAt = Number(localStorage.getItem(DISMISSED_KEY) || 0)
      if (dismissedAt && Date.now() - dismissedAt < DISMISS_TTL_MS) return
    } catch {
      /* storage unavailable (private mode) — continue without persistence */
    }

    const stashPrompt = () => {
      const event = window.__peccInstallPrompt
      if (event) {
        promptEventRef.current = event
        setVisible(true)
      }
    }

    stashPrompt()

    const handleAvailable = () => stashPrompt()
    const handleInstalled = () => {
      try {
        localStorage.setItem(INSTALLED_KEY, '1')
      } catch {
        /* ignore */
      }
      window.__peccInstallPrompt = null
      promptEventRef.current = null
      setVisible(false)
      setShowHelp(false)
    }

    window.addEventListener('pecc:install-available', handleAvailable)
    window.addEventListener('appinstalled', handleInstalled)

    // Even if the browser has not offered a native prompt yet (iOS Safari,
    // Firefox, or Chrome before engagement heuristics), still show the install
    // option on arrival. Clicking it explains how to install.
    const timer = window.setTimeout(() => {
      setVisible(true)
    }, BANNER_DELAY_MS)

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pecc:install-available', handleAvailable)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  // While the banner is visible, push the fixed navbar and page content down so
  // nothing is hidden underneath it.
  useEffect(() => {
    const root = document.documentElement
    if (!visible) {
      root.classList.remove('pwa-banner-open')
      root.style.removeProperty('--pwa-banner-h')
      return
    }

    const applyOffset = () => {
      const height = bannerRef.current?.offsetHeight || 52
      root.style.setProperty('--pwa-banner-h', `${height}px`)
      root.classList.add('pwa-banner-open')
    }

    applyOffset()
    window.addEventListener('resize', applyOffset)
    return () => {
      window.removeEventListener('resize', applyOffset)
      root.classList.remove('pwa-banner-open')
      root.style.removeProperty('--pwa-banner-h')
    }
  }, [visible])

  useEffect(() => {
    if (!showHelp) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowHelp(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [showHelp])

  const handleInstall = useCallback(async () => {
    if (isPrompting) return
    const promptEvent = promptEventRef.current || window.__peccInstallPrompt

    if (!promptEvent) {
      setPlatform(detectPlatform())
      setShowHelp(true)
      return
    }

    setIsPrompting(true)
    try {
      await promptEvent.prompt()
      const choice = await promptEvent.userChoice
      window.__peccInstallPrompt = null
      promptEventRef.current = null
      if (choice?.outcome === 'accepted') {
        setVisible(false)
        try {
          localStorage.setItem(INSTALLED_KEY, '1')
        } catch {
          /* ignore */
        }
      }
    } catch {
      setPlatform(detectPlatform())
      setShowHelp(true)
    } finally {
      setIsPrompting(false)
    }
  }, [isPrompting])

  const handleDismiss = useCallback(() => {
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()))
    } catch {
      /* ignore */
    }
    setVisible(false)
  }, [])

  if (!visible && !showHelp) return null

  return (
    <>
      {visible && (
        <div
          ref={bannerRef}
          role="region"
          aria-label="Install PECC LMS app"
          className="fixed inset-x-0 top-0 z-[55] border-b border-white/15 bg-gradient-to-r from-brand-600 via-brand-500 to-accent-600 text-white shadow-[0_10px_30px_-14px_rgba(59,109,251,.75)]"
        >
          <div className="container-page flex items-center gap-2.5 py-2 sm:gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 p-0.5 ring-1 ring-white/25 sm:h-10 sm:w-10">
              <Image
                src="/icons/icon-192.png"
                alt=""
                width={40}
                height={40}
                className="h-full w-full rounded-[10px]"
              />
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-extrabold leading-tight tracking-tight sm:text-sm">
                Install the PECC LMS app
              </p>
              <p className="hidden text-[11px] font-medium leading-snug text-white/85 sm:block">
                Download it to your device for faster access and an app-like experience.
              </p>
              <p className="truncate text-[11px] font-medium leading-snug text-white/85 sm:hidden">
                Faster access from your home screen.
              </p>
            </div>

            <button
              type="button"
              onClick={handleInstall}
              disabled={isPrompting}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-brand-700 shadow-sm transition hover:bg-brand-50 active:scale-95 disabled:opacity-70 sm:px-4 sm:py-2"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={2.4} />
              {isPrompting ? 'Opening…' : 'Install app'}
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss install prompt"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" strokeWidth={2.4} />
            </button>
          </div>
        </div>
      )}

      {showHelp && (
        <div
          className="fixed inset-0 z-[200] flex items-end justify-center bg-slate-950/55 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setShowHelp(false)
          }}
        >
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-white shadow-2xl animate-scale-in">
            <div className="relative bg-gradient-to-br from-brand-600 via-brand-500 to-accent-600 px-6 pb-6 pt-7 text-white">
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                aria-label="Close install instructions"
                className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 p-1 ring-1 ring-white/25">
                  <Image
                    src="/icons/icon-512.png"
                    alt="PECC LMS app icon"
                    width={56}
                    height={56}
                    className="h-full w-full rounded-xl"
                  />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">
                    PECC LMS
                  </p>
                  <h2 id="pwa-install-title" className="text-lg font-extrabold leading-tight">
                    Install the app on your device
                  </h2>
                </div>
              </div>
              <p className="text-xs font-medium leading-relaxed text-white/85">
                Once installed, open PECC LMS straight from your home screen or app list — it
                launches like a native app, with its own icon.
              </p>
            </div>

            <div className="px-6 py-5">
              {platform === 'ios' && (
                <ol className="space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <Share className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      Open this page in <strong className="text-slate-900">Safari</strong> and tap the{' '}
                      <strong className="text-slate-900">Share</strong> button.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <Plus className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      Scroll down and choose{' '}
                      <strong className="text-slate-900">Add to Home Screen</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      Tap <strong className="text-slate-900">Add</strong> — the PECC LMS icon will
                      appear on your home screen.
                    </span>
                  </li>
                </ol>
              )}

              {platform === 'android' && (
                <ol className="space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <MoreVertical className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      Tap the browser menu (<strong className="text-slate-900">⋮</strong>) in the
                      top-right corner.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <Smartphone className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      Choose <strong className="text-slate-900">Install app</strong> or{' '}
                      <strong className="text-slate-900">Add to Home screen</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      Confirm by tapping <strong className="text-slate-900">Install</strong> — then
                      open PECC LMS from your home screen or app drawer.
                    </span>
                  </li>
                </ol>
              )}

              {platform === 'desktop' && (
                <ol className="space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <MonitorSmartphone className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      Look for the <strong className="text-slate-900">install icon</strong> in your
                      browser&apos;s address bar (Chrome / Edge).
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <MoreVertical className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      Or open the browser menu and choose{' '}
                      <strong className="text-slate-900">Install PECC LMS</strong> /{' '}
                      <strong className="text-slate-900">Apps → Install this site as an app</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      After installing, open PECC LMS from your desktop, Start menu or app launcher.
                    </span>
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowHelp(false)
                  if (visible) handleDismiss()
                }}
                className="mt-6 w-full rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 px-4 py-3 text-sm font-bold text-white shadow-[0_14px_30px_-14px_rgba(59,109,251,.8)] transition hover:brightness-105 active:scale-[0.99]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
