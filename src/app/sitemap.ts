import type { MetadataRoute } from 'next'

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://coching-center-frontend.vercel.app'

// Generated once at build time instead of on every request, so the sitemap is
// served from the CDN and never runs a serverless function.
const lastModified = '2026-12-14'

export const dynamic = 'force-static'
export const revalidate = 86400

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ['', '/courses', '/features', '/about', '/login', '/register']
  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified,
    changeFrequency: route === '' || route === '/courses' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : route === '/courses' ? 0.9 : 0.6,
  }))
}
