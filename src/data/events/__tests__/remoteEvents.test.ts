import { describe, it, expect } from 'vitest'
import { mapRemoteEvent, mapRemoteEvents, STATIC_IDS_RESERVED_BELOW } from '../../remoteEvents'

describe('mapRemoteEvent', () => {
  it('maps required fields and offsets the id', () => {
    const raw = {
      id: 1,
      slug: 'test-event-2026-08-01',
      source: 'bot',
      title: 'Test Event',
      date: '2026-08-01',
      time: '21:00 JST',
      venue: 'Goblet 1-1',
      world: 'Mana — Titan',
      description: 'A test event',
      tags: ['Concert'],
    }
    const result = mapRemoteEvent(raw)
    expect(result.slug).toBe('test-event-2026-08-01')
    expect(result.title).toBe('Test Event')
    expect(result.tags).toEqual(['Concert'])
    expect(result.id).toBe(1 + STATIC_IDS_RESERVED_BELOW)
  })

  it('preserves optional enrichment fields when present', () => {
    const raw = {
      id: 2,
      slug: 'enriched-event-2026-09-01',
      source: 'bot',
      title: 'Enriched Event',
      date: '2026-09-01',
      time: '20:00 JST',
      venue: 'Mist 1-1',
      world: 'Elemental — Carbuncle',
      description: 'Short desc',
      tags: [],
      twitterLink: 'https://x.com/FF14_Kanade2020/status/123',
      streamLink: 'https://youtube.com/watch?v=abc',
      fullDescription: 'Long form description here.',
      endTime: '22:00 JST',
    }
    const result = mapRemoteEvent(raw)
    expect(result.twitterLink).toBe('https://x.com/FF14_Kanade2020/status/123')
    expect(result.streamLink).toBe('https://youtube.com/watch?v=abc')
    expect(result.fullDescription).toBe('Long form description here.')
    expect(result.endTime).toBe('22:00 JST')
  })

  it('returns empty tags array when tags field is missing', () => {
    const raw = {
      id: 3,
      slug: 'no-tags-2026-10-01',
      source: 'bot',
      title: 'No Tags Event',
      date: '2026-10-01',
      time: '19:00 JST',
      venue: 'Lavender Beds 1-1',
      world: 'Primal — Behemoth',
      description: 'No tags here',
    }
    const result = mapRemoteEvent(raw as never)
    expect(result.tags).toEqual([])
  })
})

describe('mapRemoteEvents', () => {
  it('throws a clear error when the response body is not an array', () => {
    expect(() => mapRemoteEvents({ error: 'oops' })).toThrow('Remote events response is not an array')
  })

  it('skips malformed rows and keeps valid ones', () => {
    const valid = { id: 1, slug: 'a', title: 'A', date: '2026-01-01', time: '12:00 JST' }
    expect(mapRemoteEvents([valid, null]).map(e => e.slug)).toEqual(['a'])
  })
})
