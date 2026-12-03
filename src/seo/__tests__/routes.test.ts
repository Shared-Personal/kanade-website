import { describe, it, expect } from 'vitest'
import type { Event } from '../../data/events/types'
import { events } from '../../data/events'
import { members, memberSlug } from '../../data/members'
import { homeSeo } from '../pages'
import { prerenderTargets, prerenderProblem, routeFile, renderSitemap, renderRobots } from '../routes'

const SITE = 'https://example.test'

const ev = (slug: string): Event => ({
  id: 1, slug, title: slug, date: '2026-01-01', time: '21:00 JST',
  venue: 'v', world: 'w', description: 'd', tags: [],
})

describe('routeFile', () => {
  it('maps routes to extension-less .html files', () => {
    expect(routeFile('/')).toBe('index.html')
    expect(routeFile('/events')).toBe('events.html')
    expect(routeFile('/events/kanade-shurei')).toBe('events/kanade-shurei.html')
  })
})

describe('prerenderTargets', () => {
  it('covers static pages, admin, every event, every member and 404', () => {
    const files = prerenderTargets(SITE, [ev('a-b')]).map(t => t.file)
    expect(files).toEqual([
      'index.html', 'events.html', 'members.html', 'gallery.html', 'contact.html', 'admin.html',
      'events/a-b.html',
      ...members.map(m => `members/${memberSlug(m)}.html`),
      '404.html',
    ])
  })

  it('accepts every real event slug', () => {
    expect(() => prerenderTargets(SITE, events)).not.toThrow()
  })

  it('rejects slugs that are not URL-safe', () => {
    expect(() => prerenderTargets(SITE, [ev('Bad Slug')])).toThrow(/not URL-safe/)
  })

  it('rejects events without an H:MM start time', () => {
    expect(() => prerenderTargets(SITE, [{ ...ev('tba'), time: 'TBA' }])).toThrow(/no H:MM start time/)
  })

  it('rejects duplicate output files', () => {
    expect(() => prerenderTargets(SITE, [ev('x'), ev('x')])).toThrow(/duplicate/)
  })
})

describe('renderSitemap', () => {
  const xml = renderSitemap(prerenderTargets(SITE, [ev('a-b')]))

  it('lists indexable routes on the site URL', () => {
    expect(xml).toContain('<loc>https://example.test/</loc>')
    expect(xml).toContain('<loc>https://example.test/events/a-b</loc>')
  })

  it('leaves out noindex routes', () => {
    expect(xml).not.toContain('/admin')
    expect(xml).not.toContain('/404')
  })

  it('throws for an indexable non-event path without a sitemap hint', () => {
    const seo = { ...homeSeo(SITE), path: '/new-page', url: `${SITE}/new-page` }
    expect(() => renderSitemap([{ file: 'new-page.html', seo }])).toThrow(/no sitemap hint/)
  })
})

describe('renderRobots', () => {
  it('blocks /admin and points at the sitemap', () => {
    expect(renderRobots(SITE)).toBe(
      'User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: https://example.test/sitemap.xml\n',
    )
  })
})

describe('prerenderProblem', () => {
  it('returns null for a prerenderable event', () => {
    expect(prerenderProblem(ev('a-b'))).toBeNull()
  })

  it('names a slug that is not URL-safe, including non-ASCII worker slugs', () => {
    expect(prerenderProblem(ev('奏-2026-11-14'))).toMatch(/not URL-safe/)
  })

  it('names a missing H:MM start time', () => {
    expect(prerenderProblem({ ...ev('tba'), time: 'TBA' })).toMatch(/no H:MM start time/)
  })
})
