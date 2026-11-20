import { describe, it, expect } from 'vitest'
import { buildBotPatch, handlePatchByDiscord, handleDeleteByDiscord } from '../handlers/botEventByDiscord'
import { fakeDb, fakeMediaEnv, authedRequest, ownMediaKey, ownMediaUrl } from './fakes'

const REF = '1234567890123456789'
const OWN_POSTER = ownMediaUrl('123e4567')
const OWN_KEY = ownMediaKey('123e4567')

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
    const { env } = fakeMediaEnv(db)
    const req = authedRequest(`/api/events/by-discord/${REF}`, { method: 'PATCH', body: JSON.stringify({ title: 'New title' }) })
    const res = await handlePatchByDiscord(REF, req, env)
    expect(res.status).toBe(200)
    const update = db.calls.find(c => c.sql.startsWith('UPDATE events'))!
    expect(update.sql).toContain('WHERE discord_event_ref = ?')
    expect(update.args).toEqual(['New title', REF])
  })

  it('returns 404 when no event has that ref', async () => {
    const { env } = fakeMediaEnv(fakeDb([null]))
    const req = authedRequest(`/api/events/by-discord/${REF}`, { method: 'PATCH', body: JSON.stringify({ title: 'x' }) })
    expect((await handlePatchByDiscord(REF, req, env)).status).toBe(404)
  })

  describe('when the poster is replaced', () => {
    const NEW_POSTER = ownMediaUrl('aaaaaaaa', 'png')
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

    it('archives our old poster once nothing uses it', async () => {
      const { env, media } = fakeMediaEnv(fakeDb([{ poster_image: OWN_POSTER }, updatedRow()]))
      expect((await handlePatchByDiscord(REF, patch(NEW_POSTER), env)).status).toBe(200)
      expect(media.put).toHaveBeenCalledWith(`archive/${OWN_KEY}`, expect.anything(), expect.anything())
      expect(media.delete).toHaveBeenCalledWith(OWN_KEY)
    })

    it('keeps the old poster while this or any other event still uses it', async () => {
      const db = fakeDb([{ poster_image: OWN_POSTER }, updatedRow()], { referencedUrls: [OWN_POSTER] })
      const { env, media } = fakeMediaEnv(db)
      await handlePatchByDiscord(REF, patch(NEW_POSTER), env)
      expect(media.delete).not.toHaveBeenCalled()
    })

    it('never touches foreign poster URLs', async () => {
      const { env, media } = fakeMediaEnv(fakeDb([{ poster_image: 'https://cdn.example.com/p.jpg' }, updatedRow()]))
      await handlePatchByDiscord(REF, patch(NEW_POSTER), env)
      expect(media.get).not.toHaveBeenCalled()
      expect(media.delete).not.toHaveBeenCalled()
    })
  })

  it('requires the API key', async () => {
    const { env } = fakeMediaEnv()
    const req = new Request(`https://api.example.com/api/events/by-discord/${REF}`, { method: 'PATCH', body: '{}' })
    expect((await handlePatchByDiscord(REF, req, env)).status).toBe(401)
  })
})

describe('handleDeleteByDiscord', () => {
  it('returns 404 when no event has that ref', async () => {
    const { env, media } = fakeMediaEnv(fakeDb([null]))
    const res = await handleDeleteByDiscord(REF, authedRequest(`/api/events/by-discord/${REF}`, { method: 'DELETE' }), env)
    expect(res.status).toBe(404)
    expect(media.delete).not.toHaveBeenCalled()
  })

  it('deletes the row and archives every image of ours it used', async () => {
    const BANNER = ownMediaUrl('bbbbbbbb')
    const SHOT = ownMediaUrl('cccccccc', 'webp')
    const db = fakeDb([{
      id: 7, poster_image: OWN_POSTER, banner_image: BANNER,
      screenshots: JSON.stringify([{ src: SHOT }]),
    }])
    const { env, media } = fakeMediaEnv(db)
    const res = await handleDeleteByDiscord(REF, authedRequest(`/api/events/by-discord/${REF}`, { method: 'DELETE' }), env)
    expect(res.status).toBe(200)
    expect(db.calls.some(c => c.sql.startsWith('DELETE FROM events') && c.args[0] === 7)).toBe(true)
    expect(media.delete.mock.calls.map(c => (c as unknown[])[0])).toEqual([
      OWN_KEY, ownMediaKey('bbbbbbbb'), ownMediaKey('cccccccc', 'webp'),
    ])
  })

  it('keeps an image another event is still using', async () => {
    const db = fakeDb([{ id: 7, poster_image: OWN_POSTER, banner_image: null, screenshots: null }], {
      referencedUrls: [OWN_POSTER],
    })
    const { env, media } = fakeMediaEnv(db)
    await handleDeleteByDiscord(REF, authedRequest(`/api/events/by-discord/${REF}`, { method: 'DELETE' }), env)
    expect(media.delete).not.toHaveBeenCalled()
  })

  it('leaves foreign poster URLs alone', async () => {
    const db = fakeDb([{ id: 7, poster_image: 'https://pbs.twimg.com/media/abc.jpg', banner_image: null, screenshots: null }])
    const { env, media } = fakeMediaEnv(db)
    await handleDeleteByDiscord(REF, authedRequest(`/api/events/by-discord/${REF}`, { method: 'DELETE' }), env)
    expect(media.delete).not.toHaveBeenCalled()
  })
})
