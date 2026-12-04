import { describe, it, expect } from 'vitest'
import { handlePostEvent, nextFreeSlug } from '../handlers/postEvent'
import { fakeDb, fakeEnv, authedRequest } from './fakes'

const REF = '1234567890123456789'
const BASE = 'kanade-live-2026-12-05'
const slugClash = () => new Error('D1_ERROR: UNIQUE constraint failed: events.slug: SQLITE_CONSTRAINT')
const refClash = () => new Error('D1_ERROR: UNIQUE constraint failed: events.discord_event_ref: SQLITE_CONSTRAINT')

const event = (extra: Record<string, unknown> = {}) => ({
  title: 'KANADE Live',
  event_start: '2026-12-05T21:00:00+09:00',
  event_end: '2026-12-05T23:00:00+09:00',
  discord_event_ref: REF,
  ...extra,
})

const insertedSlugs = (db: ReturnType<typeof fakeDb>) =>
  db.calls.filter(c => c.sql.includes('INSERT INTO events')).map(c => c.args[0])

const row = {
  id: 1, slug: 'kanade-live-2026-12-05', source: 'bot', title: 'KANADE Live',
  date: '2026-12-05', time: '21:00 JST', end_time: '23:00 JST', venue: 'Goblet 1-1',
  world: 'Mana — Titan', description: 'Live show', full_description: null, ticket_link: null,
  twitter_link: null, stream_link: null, banner_image: null, banner_position: null,
  poster_image: 'https://api.example.com/media/events/x.jpg', member_ids: null, tags: null,
  screenshots: null, discord_event_id: null, discord_event_ref: '1234567890123456789',
  created_at: '', updated_at: '',
}

function post(body: unknown) {
  return authedRequest('/api/events', { method: 'POST', body: JSON.stringify(body) })
}

describe('handlePostEvent', () => {
  it('inserts description, poster_image and discord_event_ref (as a string)', async () => {
    const db = fakeDb([null, row]) // no event for this ref yet, then the inserted row
    const { env } = fakeEnv(db)
    const res = await handlePostEvent(post({
      title: 'KANADE Live',
      event_start: '2026-12-05T21:00:00+09:00',
      event_end: '2026-12-05T23:00:00+09:00',
      location: 'Goblet 1-1 — Mana — Titan',
      description: 'Live show',
      poster_image: 'https://api.example.com/media/events/x.jpg',
      discord_event_ref: '1234567890123456789',
    }), env)

    expect(res.status).toBe(201)
    const insert = db.calls.find(c => c.sql.includes('INSERT INTO events'))!
    expect(insert.sql).toContain('discord_event_ref')
    expect(insert.args).toContain('Live show')
    expect(insert.args).toContain('https://api.example.com/media/events/x.jpg')
    expect(insert.args).toContain('1234567890123456789')
    expect(insert.args).toContain('Goblet 1-1')
    expect(insert.args).toContain('Mana — Titan')
  })

  it('inserts the banner and full description from a two-flyer post', async () => {
    const FULL = '告知\n\n登山演奏会'
    const db = fakeDb([null, row])
    const { env } = fakeEnv(db)
    const res = await handlePostEvent(post(event({
      poster_image: 'https://api.example.com/media/events/poster.jpg',
      banner_image: 'https://api.example.com/media/events/banner.jpg',
      full_description: FULL,
    })), env)

    expect(res.status).toBe(201)
    const insert = db.calls.find(c => c.sql.includes('INSERT INTO events'))!
    expect(insert.sql).toContain('banner_image')
    expect(insert.sql).toContain('full_description')
    expect(insert.args).toContain('https://api.example.com/media/events/poster.jpg')
    expect(insert.args).toContain('https://api.example.com/media/events/banner.jpg')
    expect(insert.args).toContain(FULL)
  })

  it('returns 409 with the existing slug when this Discord event is already on the site', async () => {
    const db = fakeDb([{ slug: `${BASE}-2` }])
    const { env } = fakeEnv(db)
    const res = await handlePostEvent(post(event()), env)

    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({ error: 'Event already exists', slug: `${BASE}-2` })
    expect(insertedSlugs(db)).toEqual([])
  })

  it('gives a different Discord event with the same title and date the next free slug', async () => {
    const db = fakeDb([null, { ...row, slug: `${BASE}-2` }], { allResults: [[{ slug: BASE }]] })
    const { env } = fakeEnv(db)
    const res = await handlePostEvent(post(event()), env)

    expect(res.status).toBe(201)
    expect(insertedSlugs(db)).toEqual([`${BASE}-2`])
    expect((await res.json() as { slug: string }).slug).toBe(`${BASE}-2`)
  })

  it('picks again when another event takes the slug between lookup and insert', async () => {
    const db = fakeDb([null, row], {
      allResults: [[], [{ slug: BASE }]],
      runErrors: [slugClash()],
    })
    const { env } = fakeEnv(db)
    const res = await handlePostEvent(post(event()), env)

    expect(res.status).toBe(201)
    expect(insertedSlugs(db)).toEqual([BASE, `${BASE}-2`])
  })

  it('returns 409 with the stored slug when the same Discord event is inserted concurrently', async () => {
    const db = fakeDb([null, { slug: BASE }], { runErrors: [refClash()] })
    const { env } = fakeEnv(db)
    const res = await handlePostEvent(post(event()), env)

    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({ error: 'Event already exists', slug: BASE })
  })

  it('returns a retryable 503 if every attempt loses the race', async () => {
    const db = fakeDb([null], { runErrors: [slugClash(), slugClash(), slugClash()] })
    const { env } = fakeEnv(db)
    const res = await handlePostEvent(post(event()), env)

    expect(res.status).toBe(503)
    expect(insertedSlugs(db)).toHaveLength(3)
  })

  it('still treats a slug clash as a duplicate when there is no Discord ref', async () => {
    const db = fakeDb([], { runErrors: [slugClash()] })
    const { env } = fakeEnv(db)
    const res = await handlePostEvent(post(event({ discord_event_ref: undefined })), env)

    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({ error: 'Event already exists', slug: BASE })
    expect(db.calls.some(c => c.sql.includes('LIKE'))).toBe(false)
  })

  it('returns 500 for other database errors', async () => {
    const db = fakeDb([null], { runErrors: [new Error('D1_ERROR: disk I/O error')] })
    const { env } = fakeEnv(db)
    const res = await handlePostEvent(post(event()), env)
    expect(res.status).toBe(500)
  })

  it('returns 400 for an invalid payload', async () => {
    const { env } = fakeEnv()
    const res = await handlePostEvent(post({ title: 'x', event_start: '2026-12-05T21:00:00+09:00', event_end: '2026-12-05T23:00:00+09:00', discord_event_ref: 42 }), env)
    expect(res.status).toBe(400)
  })
})

describe('nextFreeSlug', () => {
  it('keeps the base slug when it is free', () => {
    expect(nextFreeSlug(BASE, [])).toBe(BASE)
    expect(nextFreeSlug(BASE, [`${BASE}-2`])).toBe(BASE)
  })

  it('counts up from 2 and fills the first gap', () => {
    expect(nextFreeSlug(BASE, [BASE])).toBe(`${BASE}-2`)
    expect(nextFreeSlug(BASE, [BASE, `${BASE}-2`, `${BASE}-4`])).toBe(`${BASE}-3`)
  })

  it('produces slugs the site can prerender', () => {
    expect(nextFreeSlug(BASE, [BASE])).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  })
})
