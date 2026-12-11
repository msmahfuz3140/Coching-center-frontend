import type { MetadataRoute } from 'next'

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://coching-center-frontend.vercel.app'

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ['', '/courses', '/features', '/about', '/login', '/register']
  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' || route === '/courses' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : route === '/courses' ? 0.9 : 0.6,
  }))
}
