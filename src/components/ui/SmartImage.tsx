'use client'

import Image from 'next/image'
import { useState } from 'react'
import { cn } from '@/lib/cn'

type SmartImageProps = {
  src?: string | null
  alt: string
  className?: string
  wrapperClassName?: string
  sizes?: string
  priority?: boolean
  /** Simple fallback node shown when the image is missing or fails to load. */
  fallback?: React.ReactNode
}

const OPTIMIZED_HOSTS = [
  'res.cloudinary.com',
  'images.unsplash.com',
  'i.ytimg.com',
  'img.youtube.com',
  'ui-avatars.com',
]

function isOptimizable(src?: string | null) {
  if (!src) return false
  if (src.startsWith('/')) return true
  if (!src.startsWith('https://')) return false
  try {
    const host = new URL(src).hostname
    return OPTIMIZED_HOSTS.some((allowed) => host === allowed || host.endsWith('.vercel.app'))
  } catch {
    return false
  }
}

/**
 * Lazy, layout-safe course/notice image with a graceful fallback.
 * Uses next/image for supported hosts (AVIF/WebP + responsive sizes) and a
 * plain lazy image for arbitrary legacy URLs.
 */
export default function SmartImage({
  src,
  alt,
  className,
  wrapperClassName,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  priority = false,
  fallback,
}: SmartImageProps) {
  const [failed, setFailed] = useState(false)
  const showFallback = !src || failed

  return (
    <div className={cn('relative h-full w-full overflow-hidden bg-slate-100', wrapperClassName)}>
      {showFallback ? (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-brand-50 text-slate-400">
          {fallback ?? (
            <svg className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Z" />
            </svg>
          )}
        </div>
      ) : isOptimizable(src) ? (
        <Image
          src={src as string}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          loading={priority ? undefined : 'lazy'}
          className={cn('object-cover', className)}
          onError={() => setFailed(true)}
        />
      ) : (
        // Legacy/external URL that isn't in the optimizer allow-list.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src as string}
          alt={alt}
          loading="lazy"
          decoding="async"
          className={cn('h-full w-full object-cover', className)}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  )
}
