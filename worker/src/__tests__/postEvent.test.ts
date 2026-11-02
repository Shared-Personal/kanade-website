import { describe, it, expect } from 'vitest'
import { handlePostEvent } from '../handlers/postEvent'
import { fakeDb, fakeEnv, authedRequest } from './fakes'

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
    const db = fakeDb([row])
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

  it('returns 400 for an invalid payload', async () => {
    const { env } = fakeEnv()
    const res = await handlePostEvent(post({ title: 'x', event_start: '2026-12-05T21:00:00+09:00', event_end: '2026-12-05T23:00:00+09:00', discord_event_ref: 42 }), env)
    expect(res.status).toBe(400)
  })
})
