import { describe, it, expect } from 'vitest'
import type { Event } from '../../data/events/types'
import { eventJsonLd, eventEndDate, organizationJsonLd, websiteJsonLd, breadcrumbJsonLd } from '../jsonLd'

const SITE = 'https://example.test'

const baseEvent: Event = {
  id: 1,
  slug: 'test-live',
  title: 'Test Live',
  date: '2026-10-03',
  time: '21:00 JST',
  venue: 'The Goblet 26-13',
  world: 'Meteor — Shinryu',
  description: 'A test event',
  tags: [],
}

describe('eventEndDate', () => {
  it('is undefined without endTime', () => {
    expect(eventEndDate(baseEvent)).toBeUndefined()
  })
  it('uses the same day when the end is after the start', () => {
    expect(eventEndDate({ ...baseEvent, endTime: '23:15' })).toBe('2026-10-03T23:15+09:00')
  })
  it('rolls over to the next day for overnight events', () => {
    expect(eventEndDate({ ...baseEvent, date: '2026-10-31', time: '22:00 JST', endTime: '01:00' }))
      .toBe('2026-11-01T01:00+09:00')
  })
  it('rolls a 24:00 end over to 00:00 of the next day', () => {
    expect(eventEndDate({ ...baseEvent, date: '2026-05-30', time: '21:00 JST', endTime: '24:00 JST' }))
      .toBe('2026-05-31T00:00+09:00')
  })
})

describe('eventJsonLd', () => {
  it('builds an online, scheduled, free Event', () => {
    const ld = eventJsonLd(baseEvent, SITE, [{ name: 'Ram Minakaze' }]) as Record<string, unknown>
    expect(ld['@type']).toBe('Event')
    expect(ld.startDate).toBe('2026-10-03T21:00+09:00')
    expect(ld.endDate).toBeUndefined()
    expect(ld.url).toBe('https://example.test/events/test-live')
    expect(ld.eventAttendanceMode).toBe('https://schema.org/OnlineEventAttendanceMode')
    expect(ld.eventStatus).toBe('https://schema.org/EventScheduled')
    expect(ld.location).toEqual({
      '@type': 'VirtualLocation',
      url: 'https://example.test/events/test-live',
      name: 'The Goblet 26-13, Meteor — Shinryu',
    })
    expect(ld.performer).toEqual([{ '@type': 'Person', name: 'Ram Minakaze' }])
    expect(ld.offers).toMatchObject({ '@type': 'Offer', price: 0, priceCurrency: 'JPY' })
    expect(ld.image).toEqual(['https://example.test/og/default.jpg'])
  })
  it('uses the banner as image and omits performer when there are none', () => {
    const ld = eventJsonLd({ ...baseEvent, bannerImage: 'media/events/x/banner.webp' }, SITE, []) as Record<string, unknown>
    expect(ld.image).toEqual(['https://example.test/media/events/x/banner.webp'])
    expect(ld).not.toHaveProperty('performer')
  })
})

describe('site-level JSON-LD', () => {
  it('describes KANADE as a PerformingGroup with its X profile', () => {
    const ld = organizationJsonLd(SITE) as Record<string, unknown>
    expect(ld['@type']).toBe('PerformingGroup')
    expect(ld.url).toBe('https://example.test/')
    expect(ld.sameAs).toEqual(['https://x.com/FF14_Kanade2020'])
  })
  it('describes the WebSite in Japanese and English', () => {
    expect(websiteJsonLd(SITE)).toMatchObject({ '@type': 'WebSite', inLanguage: ['ja', 'en'] })
  })

  it('gives the site the alternate name "FF14 KANADE" for Google', () => {
    expect(websiteJsonLd(SITE)).toMatchObject({ name: 'KANADE', alternateName: 'FF14 KANADE' })
  })
  it('numbers breadcrumb items from 1 with absolute URLs', () => {
    const ld = breadcrumbJsonLd([{ name: 'ホーム', path: '/' }, { name: 'イベント', path: '/events' }], SITE) as {
      itemListElement: { position: number; item: string }[]
    }
    expect(ld.itemListElement.map(i => [i.position, i.item])).toEqual([
      [1, 'https://example.test/'],
      [2, 'https://example.test/events'],
    ])
  })
})
