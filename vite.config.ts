import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { events } from './src/data/events'

interface SitemapEntry {
  path: string
  priority: string
  changefreq: string
}

const STATIC_PAGES: SitemapEntry[] = [
  { path: '/',        priority: '1.0', changefreq: 'monthly' },
  { path: '/events',  priority: '0.9', changefreq: 'weekly' },
  { path: '/members', priority: '0.7', changefreq: 'monthly' },
  { path: '/gallery', priority: '0.7', changefreq: 'monthly' },
  { path: '/contact', priority: '0.5', changefreq: 'yearly' },
]

/** Emits sitemap.xml at build time so every static event page is always listed. */
function sitemapPlugin(siteUrl: string): Plugin {
  return {
    name: 'kanade-sitemap',
    apply: 'build',
    generateBundle() {
      const entries: SitemapEntry[] = [
        ...STATIC_PAGES,
        ...events.map(e => ({ path: `/events/${e.slug}`, priority: '0.8', changefreq: 'monthly' })),
      ]
      const urls = entries
        .map(({ path, priority, changefreq }) =>
          `  <url>\n    <loc>${siteUrl}${path}</loc>\n    <priority>${priority}</priority>\n    <changefreq>${changefreq}</changefreq>\n  </url>`,
        )
        .join('\n')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const siteUrl = (env.VITE_SITE_URL ?? 'https://kanade-website.pages.dev').replace(/\/$/, '')
  return {
    plugins: [react(), sitemapPlugin(siteUrl)],
    base: '/',
  }
})
