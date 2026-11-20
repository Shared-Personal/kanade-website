import { describe, it, expect } from 'vitest'
import type { Event } from '../../data/events/types'
import { homeSeo, eventsSeo, membersSeo, gallerySeo, contactSeo, eventSeo, notFoundSeo, adminSeo } from '../pages'

const SITE = 'https://example.test'

const event: Event = {
  id: 1,
  slug: 'test-live',
  title: 'KANADE ~秋麗~',
  date: '2026-10-03',
  time: '21:00 JST',
  venue: 'The Goblet 26-13',
  world: 'Meteor — Shinryu',
  description: '10月の演奏会！',
  tags: [],
  memberIds: [13, 99999],
}

describe('static page builders', () => {
  it.each([
    [homeSeo, '/', 'KANADE | ファイナルファンタジーXIV パフォーミンググループ'],
    [eventsSeo, '/events', 'イベント | KANADE'],
    [membersSeo, '/members', 'メンバー | KANADE'],
    [gallerySeo, '/gallery', 'ギャラリー | KANADE'],
    [contactSeo, '/contact', 'お問い合わせ | KANADE'],
  ])('%#: path, canonical, title and default image', (build, path, title) => {
    const seo = build(SITE)
    expect(seo.path).toBe(path)
    expect(seo.url).toBe(`${SITE}${path}`)
    expect(seo.title).toBe(title)
    expect(seo.image).toBe(`${SITE}/og/default.jpg`)
    expect(seo.noindex).toBeFalsy()
    expect(seo.description.length).toBeGreaterThan(20)
  })

  it('home carries the PerformingGroup and WebSite JSON-LD', () => {
    expect(homeSeo(SITE).jsonLd.map(d => (d as { '@type': string })['@type'])).toEqual(['PerformingGroup', 'WebSite'])
  })

  it('not-found and admin are noindex', () => {
    expect(notFoundSeo(SITE).noindex).toBe(true)
    expect(adminSeo(SITE).noindex).toBe(true)
  })
})

describe('eventSeo', () => {
  it('builds title, description, type and JSON-LD for an event', () => {
    const seo = eventSeo(event, SITE)
    expect(seo.path).toBe('/events/test-live')
    expect(seo.url).toBe(`${SITE}/events/test-live`)
    expect(seo.title).toBe('KANADE ~秋麗~ | KANADE')
    expect(seo.description).toBe('2026年10月3日 21:00 JST｜The Goblet 26-13（Meteor — Shinryu）｜10月の演奏会！')
    expect(seo.type).toBe('article')
    expect(seo.imageAlt).toBe('KANADE ~秋麗~')
    const [ld, crumbs] = seo.jsonLd as Record<string, unknown>[]
    expect(ld['@type']).toBe('Event')
    // member 13 exists (Ram Minakaze); unknown ids are dropped
    expect(ld.performer).toEqual([{ '@type': 'Person', name: 'Ram Minakaze' }])
    expect(crumbs['@type']).toBe('BreadcrumbList')
  })

  it('uses the event banner as the share image', () => {
    expect(eventSeo({ ...event, bannerImage: 'media/events/x/b.webp' }, SITE).image)
      .toBe(`${SITE}/media/events/x/b.webp`)
  })
})
