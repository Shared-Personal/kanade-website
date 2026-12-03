import type { Event } from '../data/events/types'
import { members } from '../data/members'
import { adminSeo, contactSeo, eventSeo, eventsSeo, gallerySeo, homeSeo, memberSeo, membersSeo, notFoundSeo } from './pages'
import { escapeHtml } from './renderHead'
import type { PageSeo } from './types'

export interface PrerenderTarget {
  /** Output path relative to dist/ */
  file: string
  seo: PageSeo
}

const SAFE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Cloudflare Pages serves /events from events.html, so URLs keep no trailing slash. */
export function routeFile(path: string): string {
  return path === '/' ? 'index.html' : `${path.replace(/^\//, '')}.html`
}

/** Why this event cannot get a prerendered page, or null if it can. */
export function prerenderProblem(e: Pick<Event, 'slug' | 'time'>): string | null {
  if (!SAFE_SLUG.test(e.slug)) return `event slug is not URL-safe: "${e.slug}"`
  if (!/\d{1,2}:\d{2}/.test(e.time)) return `event "${e.slug}" has no H:MM start time: "${e.time}"`
  return null
}

export function prerenderTargets(siteUrl: string, events: readonly Event[]): PrerenderTarget[] {
  for (const e of events) {
    const problem = prerenderProblem(e)
    if (problem) throw new Error(`[seo] ${problem}`)
  }
  const pages = [homeSeo, eventsSeo, membersSeo, gallerySeo, contactSeo, adminSeo].map(build => build(siteUrl))
  const targets: PrerenderTarget[] = [
    ...pages,
    ...events.map(e => eventSeo(e, siteUrl)),
    ...members.map(m => memberSeo(m, siteUrl)),
  ]
    .map(seo => ({ file: routeFile(seo.path), seo }))
  targets.push({ file: '404.html', seo: notFoundSeo(siteUrl) })

  const seen = new Set<string>()
  for (const { file } of targets) {
    if (seen.has(file)) throw new Error(`[seo] duplicate prerender file: ${file}`)
    seen.add(file)
  }
  return targets
}

const SITEMAP_HINTS: Record<string, { priority: string; changefreq: string }> = {
  '/':        { priority: '1.0', changefreq: 'monthly' },
  '/events':  { priority: '0.9', changefreq: 'weekly' },
  '/members': { priority: '0.7', changefreq: 'monthly' },
  '/gallery': { priority: '0.7', changefreq: 'monthly' },
  '/contact': { priority: '0.5', changefreq: 'yearly' },
}
const EVENT_HINT = { priority: '0.8', changefreq: 'monthly' }
const MEMBER_HINT = { priority: '0.6', changefreq: 'monthly' }

export function renderSitemap(targets: readonly PrerenderTarget[]): string {
  const urls = targets
    .filter(t => !t.seo.noindex)
    .map(({ seo }) => {
      const hint = SITEMAP_HINTS[seo.path]
        ?? (seo.path.startsWith('/events/') ? EVENT_HINT : seo.path.startsWith('/members/') ? MEMBER_HINT : undefined)
      if (!hint) throw new Error(`[seo] no sitemap hint for ${seo.path}`)
      const { priority, changefreq } = hint
      return `  <url>\n    <loc>${escapeHtml(seo.url)}</loc>\n    <priority>${priority}</priority>\n    <changefreq>${changefreq}</changefreq>\n  </url>`
    })
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

export function renderRobots(siteUrl: string): string {
  return `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${siteUrl}/sitemap.xml\n`
}
