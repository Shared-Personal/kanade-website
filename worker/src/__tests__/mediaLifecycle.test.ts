import { describe, it, expect } from 'vitest'
import { archiveKeyFor, imageUrlsOf, releaseMedia } from '../mediaLifecycle'
import { API_ORIGIN, fakeDb, fakeMediaEnv, ownMediaKey, ownMediaUrl } from './fakes'

const POSTER = ownMediaUrl('11111111')
const POSTER_KEY = ownMediaKey('11111111')

describe('imageUrlsOf', () => {
  it('collects poster, banner and screenshot URLs, skipping empty columns', () => {
    expect(imageUrlsOf({
      poster_image: 'p', banner_image: null,
      screenshots: JSON.stringify([{ src: 's1' }, { src: 's2', caption: 'c' }]),
    })).toEqual(['p', 's1', 's2'])
  })

  it('tolerates missing or malformed screenshot JSON', () => {
    expect(imageUrlsOf({ poster_image: null, banner_image: 'b', screenshots: 'not json' })).toEqual(['b'])
  })
})

describe('archiveKeyFor', () => {
  it('prefixes the key with archive/', () => {
    expect(archiveKeyFor(POSTER_KEY)).toBe(`archive/${POSTER_KEY}`)
  })
})

describe('releaseMedia', () => {
  it('moves an image nothing uses any more into archive/', async () => {
    const { env, media } = fakeMediaEnv(fakeDb())
    await releaseMedia([POSTER], API_ORIGIN, env)
    expect(media.put).toHaveBeenCalledWith(
      `archive/${POSTER_KEY}`, expect.anything(), { httpMetadata: { contentType: 'image/jpeg' } },
    )
    expect(media.delete).toHaveBeenCalledWith(POSTER_KEY)
  })

  it('leaves an image alone while any event still uses it', async () => {
    const { env, media } = fakeMediaEnv(fakeDb([], { referencedUrls: [POSTER] }))
    await releaseMedia([POSTER], API_ORIGIN, env)
    expect(media.put).not.toHaveBeenCalled()
    expect(media.delete).not.toHaveBeenCalled()
  })

  it('checks screenshots by their exact JSON-encoded URL', async () => {
    const db = fakeDb()
    const { env } = fakeMediaEnv(db)
    await releaseMedia([POSTER], API_ORIGIN, env)
    const check = db.calls.find(c => c.sql.includes('instr'))!
    expect(check.args).toEqual([POSTER, JSON.stringify(POSTER)])
  })

  it('never touches images hosted elsewhere or empty values', async () => {
    const { env, media, db } = fakeMediaEnv(fakeDb())
    await releaseMedia(['https://pbs.twimg.com/media/a.jpg', 'media/events/x/poster.webp', null, ''], API_ORIGIN, env)
    expect(db.calls).toHaveLength(0)
    expect(media.get).not.toHaveBeenCalled()
  })

  it('handles each URL once even if it is listed twice', async () => {
    const { env, media } = fakeMediaEnv(fakeDb())
    await releaseMedia([POSTER, POSTER], API_ORIGIN, env)
    expect(media.delete).toHaveBeenCalledTimes(1)
  })

  it('does nothing when the object is already gone from R2', async () => {
    const { env, media } = fakeMediaEnv(fakeDb())
    media.get.mockResolvedValueOnce(null)
    await releaseMedia([POSTER], API_ORIGIN, env)
    expect(media.put).not.toHaveBeenCalled()
    expect(media.delete).not.toHaveBeenCalled()
  })
})
