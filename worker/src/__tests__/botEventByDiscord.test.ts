import { describe, it, expect } from 'vitest'
import { buildBotPatch, handlePatchByDiscord, handleDeleteByDiscord } from '../handlers/botEventByDiscord'
import { fakeDb, fakeEnv, authedRequest, API_ORIGIN } from './fakes'

const REF = '1234567890123456789'
const OWN_POSTER = `${API_ORIGIN}/media/events/123e4567-e89b-12d3-a456-426614174000.jpg`

describe('buildBotPatch', () => {
  it('maps bot fields onto columns', () => {
    const patch = buildBotPatch({
      title: 'New title',
      event_start: '2026-12-05T21:00:00+09:00',
      event_end: '2026-12-05T23:30:00+09:00',
      location: 'Mist 5-10 — Gaia — Alexander',
      description: 'Updated',
    })
    if ('error' in patch) throw new Error(patch.error)
    expect(patch.clauses).toEqual([
      'title = ?', 'date = ?', 'time = ?', 'end_time = ?', 'venue = ?', 'world = ?', 'description = ?',
    ])
    expect(patch.values).toEqual([
      'New title', '2026-12-05', '21:00 JST', '23:30 JST', 'Mist 5-10', 'Gaia — Alexander', 'Updated',
    ])
  })

  it('rejects empty patches, empty titles, bad dates and unsafe posters', () => {
    expect(buildBotPatch({})).toEqual({ error: 'No fields to update' })
    expect(buildBotPatch({ title: '' })).toHaveProperty('error')
    expect(buildBotPatch({ event_start: 'nope' })).toHaveProperty('error')
    expect(buildBotPatch({ poster_image: 'javascript:alert(1)' })).toHaveProperty('error')
  })
})

describe('handlePatchByDiscord', () => {
  it('updates by discord_event_ref and returns the row', async () => {
    const db = fakeDb([{ id: 7, slug: 's', source: 'bot', title: 'New title', date: '2026-12-05', time: '21:00 JST', end_time: null, venue: '', world: '', description: '', full_description: null, ticket_link: null, twitter_link: null, stream_link: null, banner_image: null, banner_position: null, poster_image: null, member_ids: null, tags: null, screenshots: null, discord_event_id: null, discord_event_ref: REF, created_at: '', updated_at: '' }])
    const { env } = fakeEnv(db)
    const req = authedRequest(`/api/events/by-discord/${REF}`, { method: 'PATCH', body: JSON.stringify({ title: 'New title' }) })
    const res = await handlePatchByDiscord(REF, req, env)
    expect(res.status).toBe(200)
    const update = db.calls.find(c => c.sql.startsWith('UPDATE events'))!
    expect(update.sql).toContain('WHERE discord_event_ref = ?')
    expect(update.args).toEqual(['New title', REF])
  })

  it('returns 404 when no event has that ref', async () => {
    const { env } = fakeEnv(fakeDb([null]))
    const req = authedRequest(`/api/events/by-discord/${REF}`, { method: 'PATCH', body: JSON.stringify({ title: 'x' }) })
    expect((await handlePatchByDiscord(REF, req, env)).status).toBe(404)
  })

  describe('when the poster is replaced', () => {
    const NEW_POSTER = `${API_ORIGIN}/media/events/aaaaaaaa-e89b-12d3-a456-426614174000.png`
    const OWN_KEY = 'events/123e4567-e89b-12d3-a456-426614174000.jpg'
    const updatedRow = (extra: Record<string, unknown> = {}) => ({
      id: 7, slug: 's', source: 'bot', title: 't', date: '2026-12-05', time: '21:00 JST', end_time: null,
      venue: '', world: '', description: '', full_description: null, ticket_link: null, twitter_link: null,
      stream_link: null, banner_image: null, banner_position: null, poster_image: NEW_POSTER, member_ids: null,
      tags: null, screenshots: null, discord_event_id: null, discord_event_ref: REF, created_at: '', updated_at: '',
      ...extra,
    })
    const patch = (poster: string) => authedRequest(`/api/events/by-discord/${REF}`, {
      method: 'PATCH', body: JSON.stringify({ poster_image: poster }),
    })

    it('deletes our old poster from R2', async () => {
      const { env, media } = fakeEnv(fakeDb([{ poster_image: OWN_POSTER }, updatedRow()]))
      expect((await handlePatchByDiscord(REF, patch(NEW_POSTER), env)).status).toBe(200)
      expect(media.delete).toHaveBeenCalledWith(OWN_KEY)
    })

    it('keeps the old poster when it is unchanged or reused as the banner or a screenshot', async () => {
      const cases = [
        updatedRow({ poster_image: OWN_POSTER }),
        updatedRow({ banner_image: OWN_POSTER }),
        updatedRow({ screenshots: JSON.stringify([{ src: OWN_POSTER }]) }),
      ]
      for (const row of cases) {
        const { env, media } = fakeEnv(fakeDb([{ poster_image: OWN_POSTER }, row]))
        await handlePatchByDiscord(REF, patch(String(row.poster_image)), env)
        expect(media.delete).not.toHaveBeenCalled()
      }
    })

    it('never deletes foreign poster URLs', async () => {
      const { env, media } = fakeEnv(fakeDb([{ poster_image: 'https://cdn.example.com/p.jpg' }, updatedRow()]))
      await handlePatchByDiscord(REF, patch(NEW_POSTER), env)
      expect(media.delete).not.toHaveBeenCalled()
    })
  })

  it('requires the API key', async () => {
    const { env } = fakeEnv()
    const req = new Request(`${API_ORIGIN}/api/events/by-discord/${REF}`, { method: 'PATCH', body: '{}' })
    expect((await handlePatchByDiscord(REF, req, env)).status).toBe(401)
  })
})

describe('handleDeleteByDiscord', () => {
  it('returns 404 when no event has that ref', async () => {
    const { env, media } = fakeEnv(fakeDb([null]))
    const res = await handleDeleteByDiscord(REF, authedRequest(`/api/events/by-discord/${REF}`, { method: 'DELETE' }), env)
    expect(res.status).toBe(404)
    expect(media.delete).not.toHaveBeenCalled()
  })

  it('deletes the row and our own poster from R2', async () => {
    const db = fakeDb([{ id: 7, poster_image: OWN_POSTER }])
    const { env, media } = fakeEnv(db)
    const res = await handleDeleteByDiscord(REF, authedRequest(`/api/events/by-discord/${REF}`, { method: 'DELETE' }), env)
    expect(res.status).toBe(200)
    expect(db.calls.some(c => c.sql.startsWith('DELETE FROM events') && c.args[0] === 7)).toBe(true)
    expect(media.delete).toHaveBeenCalledWith('events/123e4567-e89b-12d3-a456-426614174000.jpg')
  })

  it('leaves foreign poster URLs alone', async () => {
    const db = fakeDb([{ id: 7, poster_image: 'https://pbs.twimg.com/media/abc.jpg' }])
    const { env, media } = fakeEnv(db)
    await handleDeleteByDiscord(REF, authedRequest(`/api/events/by-discord/${REF}`, { method: 'DELETE' }), env)
    expect(media.delete).not.toHaveBeenCalled()
  })
})
