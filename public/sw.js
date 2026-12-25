/* PECC LMS service worker
 *
 * Purpose:
 *  - Provide the fetch handler required for PWA installability.
 *  - Speed up repeat visits by serving static assets from a local cache
 *    (stale-while-revalidate).
 *  - Show a branded offline fallback for public pages when there is no network.
 *
 * It deliberately never intercepts API calls, authentication pages, uploads,
 * dashboards or admin routes, so private, per-user data is never cached here
 * and existing behaviour stays untouched.
 */
const VERSION = 'pecc-v1'
const STATIC_CACHE = `${VERSION}-static`
const PAGE_CACHE = `${VERSION}-pages`

const PRECACHE_URLS = [
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/offline.html',
]

const EXCLUDED_PREFIXES = [
  '/api/',
  '/dashboard',
  '/admin',
  '/uploads/',
  '/login',
  '/register',
  '/forgot-password',
  '/verify-email',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !key.startsWith(VERSION))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

function isExcluded(pathname) {
  return EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

function isStaticAsset(pathname) {
  if (pathname.startsWith('/_next/static/')) return true
  if (pathname.startsWith('/icons/')) return true
  return /\.(?:css|js|mjs|woff2?|ttf|otf|png|jpe?g|webp|avif|gif|svg|ico)$/i.test(pathname)
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  let url
  try {
    url = new URL(request.url)
  } catch {
    return
  }

  // Same-origin only; cross-origin CDN/YouTube/images stay untouched.
  if (url.origin !== self.location.origin) return
  if (isExcluded(url.pathname)) return

  // Static assets: serve cached instantly, refresh in the background.
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request)
        const network = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              cache.put(request, response.clone()).catch(() => {})
            }
            return response
          })
          .catch(() => cached)
        return cached || network
      })
    )
    return
  }

  // Public page navigations: always try the network first so content is fresh;
  // fall back to the last cached copy or the offline page when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone()
            caches
              .open(PAGE_CACHE)
              .then((cache) => cache.put(request, copy))
              .catch(() => {})
          }
          return response
        })
        .catch(async () => {
          const cached = await caches.match(request)
          if (cached) return cached
          const offline = await caches.match('/offline.html')
          if (offline) return offline
          return new Response('You are offline.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          })
        })
    )
  }
})
