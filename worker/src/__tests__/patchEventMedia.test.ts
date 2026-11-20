import { describe, it, expect } from 'vitest'
import { handlePatchEvent } from '../handlers/patchEvent'
import { fakeDb, fakeMediaEnv, authedRequest, ownMediaKey, ownMediaUrl } from './fakes'

const OLD_BANNER = ownMediaUrl('11111111')
const NEW_BANNER = ownMediaUrl('22222222')
const POSTER = ownMediaUrl('33333333')

const row = (extra: Record<string, unknown> = {}) => ({
  id: 1, slug: 'ev', source: 'bot', title: 't', date: '2026-12-05', time: '21:00 JST', end_time: null,
  venue: '', world: '', description: '', full_description: null, ticket_link: null, twitter_link: null,
  stream_link: null, banner_image: NEW_BANNER, banner_position: null, poster_image: POSTER, member_ids: null,
  tags: null, screenshots: null, discord_event_id: null, discord_event_ref: null, created_at: '', updated_at: '',
  ...extra,
})

const patch = (body: object) => authedRequest('/api/events/ev', {
  method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
})

describe('handlePatchEvent image cleanup', () => {
  it('archives the replaced banner and keeps the poster that is still in use', async () => {
    const before = { poster_image: POSTER, banner_image: OLD_BANNER, screenshots: null }
    const db = fakeDb([before, row()], { referencedUrls: [POSTER] })
    const { env, media } = fakeMediaEnv(db)

    const res = await handlePatchEvent('ev', patch({ bannerImage: NEW_BANNER, posterImage: POSTER }), env)

    expect(res.status).toBe(200)
    expect(media.delete).toHaveBeenCalledTimes(1)
    expect(media.delete).toHaveBeenCalledWith(ownMediaKey('11111111'))
  })

  it('archives a screenshot removed from the list', async () => {
    const shot = ownMediaUrl('44444444', 'webp')
    const before = { poster_image: null, banner_image: null, screenshots: JSON.stringify([{ src: shot }]) }
    const { env, media } = fakeMediaEnv(fakeDb([before, row()]))

    await handlePatchEvent('ev', patch({ screenshots: [] }), env)

    expect(media.delete).toHaveBeenCalledWith(ownMediaKey('44444444', 'webp'))
  })

  it('skips the image lookup entirely when no image field is sent', async () => {
    const db = fakeDb([row()])
    const { env, media } = fakeMediaEnv(db)

    await handlePatchEvent('ev', patch({ venue: 'Goblet 1-1' }), env)

    expect(db.calls.some(c => c.sql.startsWith('SELECT poster_image'))).toBe(false)
    expect(media.get).not.toHaveBeenCalled()
  })
})
