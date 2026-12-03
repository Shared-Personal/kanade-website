import { describe, it, expect } from 'vitest'
import type { Event } from '../../data/events/types'
import { homeSeo, eventsSeo, membersSeo, gallerySeo, contactSeo, eventSeo, memberSeo, notFoundSeo, adminSeo } from '../pages'
import type { Member } from '../../data/members'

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
    expect(ld.performer).toEqual([{ '@type': 'Person', name: 'Ram Minakaze', url: `${SITE}/members/ram-minakaze` }])
    expect(crumbs['@type']).toBe('BreadcrumbList')
  })

  it('uses the event banner as the share image', () => {
    expect(eventSeo({ ...event, bannerImage: 'media/events/x/b.webp' }, SITE).image)
      .toBe(`${SITE}/media/events/x/b.webp`)
  })
})

describe('memberSeo', () => {
  const member: Member = {
    id: 1, name: 'Shia Crawford', nameJa: 'シア・クロフォード', roles: ['Representative', 'MC'],
    job: 'Dancer', twitterHandle: 'kotori1100', world: 'Tonberry',
    bio: 'The heart and soul of KANADE.', bioJa: 'KANADEの創設者であり団長。', color: '',
    image: 'media/members/Shia Crawford/Shia.webp',
  }

  it('builds a profile page with Person and breadcrumb JSON-LD', () => {
    const seo = memberSeo(member, SITE)
    expect(seo.path).toBe('/members/shia-crawford')
    expect(seo.url).toBe(`${SITE}/members/shia-crawford`)
    expect(seo.title).toBe('シア・クロフォード（Shia Crawford） | KANADE')
    expect(seo.description).toBe('FF14 演奏グループ KANADE の団長・MC。KANADEの創設者であり団長。 The heart and soul of KANADE.')
    expect(seo.type).toBe('profile')
    // Spaces in the image path are encoded.
    expect(seo.image).toBe(`${SITE}/media/members/Shia%20Crawford/Shia.webp`)
    const [person, crumbs] = seo.jsonLd as Record<string, unknown>[]
    expect(person).toMatchObject({
      '@type': 'Person',
      name: 'Shia Crawford',
      alternateName: 'シア・クロフォード',
      jobTitle: ['Representative', 'MC'],
      sameAs: ['https://x.com/kotori1100'],
      memberOf: { '@id': `${SITE}/#organization` },
    })
    expect(crumbs['@type']).toBe('BreadcrumbList')
  })

  it('falls back to the default image and leaves out sameAs without an X handle', () => {
    const seo = memberSeo({ ...member, image: undefined, twitterHandle: undefined }, SITE)
    expect(seo.image).toBe(`${SITE}/og/default.jpg`)
    expect(seo.jsonLd[0]).not.toHaveProperty('sameAs')
    expect(seo.jsonLd[0]).not.toHaveProperty('image')
  })
})
