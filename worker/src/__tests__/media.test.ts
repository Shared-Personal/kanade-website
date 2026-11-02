import { describe, it, expect } from 'vitest'
import { mediaExtension, mediaKeyFromUrl, handlePostMedia, handleGetMedia, MAX_MEDIA_BYTES } from '../media'
import { fakeEnv, fakeR2, authedRequest, API_ORIGIN } from './fakes'

const KEY = 'events/123e4567-e89b-12d3-a456-426614174000.jpg'

describe('mediaExtension', () => {
  it('maps allowed image types (ignoring parameters and case)', () => {
    expect(mediaExtension('image/jpeg')).toBe('jpg')
    expect(mediaExtension('image/PNG; charset=binary')).toBe('png')
    expect(mediaExtension('image/webp')).toBe('webp')
  })

  it('rejects everything else', () => {
    expect(mediaExtension('image/svg+xml')).toBeNull()
    expect(mediaExtension('text/html')).toBeNull()
    expect(mediaExtension(null)).toBeNull()
  })
})

describe('mediaKeyFromUrl', () => {
  it('extracts our own media keys', () => {
    expect(mediaKeyFromUrl(`${API_ORIGIN}/media/${KEY}`, API_ORIGIN)).toBe(KEY)
  })

  it('ignores other origins, other paths and malformed keys', () => {
    expect(mediaKeyFromUrl(`https://evil.example.com/media/${KEY}`, API_ORIGIN)).toBeNull()
    expect(mediaKeyFromUrl(`${API_ORIGIN}/other/${KEY}`, API_ORIGIN)).toBeNull()
    expect(mediaKeyFromUrl(`${API_ORIGIN}/media/events/../secret.jpg`, API_ORIGIN)).toBeNull()
    expect(mediaKeyFromUrl('media/events/x/poster.webp', API_ORIGIN)).toBeNull()
    expect(mediaKeyFromUrl(null, API_ORIGIN)).toBeNull()
  })
})

describe('handlePostMedia', () => {
  it('requires the API key', async () => {
    const { env } = fakeEnv()
    const res = await handlePostMedia(new Request(`${API_ORIGIN}/api/media`, { method: 'POST' }), env)
    expect(res.status).toBe(401)
  })

  it('rejects unsupported content types with 415', async () => {
    const { env, media } = fakeEnv()
    const req = authedRequest('/api/media', { method: 'POST', headers: { 'Content-Type': 'text/html' }, body: 'x' })
    const res = await handlePostMedia(req, env)
    expect(res.status).toBe(415)
    expect(media.put).not.toHaveBeenCalled()
  })

  it('rejects empty and oversized bodies', async () => {
    const { env } = fakeEnv()
    const empty = authedRequest('/api/media', { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: new Uint8Array(0) })
    expect((await handlePostMedia(empty, env)).status).toBe(400)

    const big = authedRequest('/api/media', { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: new Uint8Array(MAX_MEDIA_BYTES + 1) })
    expect((await handlePostMedia(big, env)).status).toBe(413)
  })

  it('stores the image under events/<uuid>.<ext> and returns its public URL', async () => {
    const { env, media } = fakeEnv()
    const req = authedRequest('/api/media', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: new Uint8Array([0xff, 0xd8, 0xff]) })
    const res = await handlePostMedia(req, env)
    expect(res.status).toBe(201)
    const { url } = await res.json() as { url: string }
    expect(url).toMatch(new RegExp(`^${API_ORIGIN}/media/events/[0-9a-f-]{36}\\.jpg$`))
    expect(media.put).toHaveBeenCalledOnce()
    const [key, , options] = media.put.mock.calls[0] as unknown as [string, ArrayBuffer, { httpMetadata: { contentType: string } }]
    expect(url.endsWith(key)).toBe(true)
    expect(options.httpMetadata.contentType).toBe('image/jpeg')
  })
})

describe('handleGetMedia', () => {
  it('returns 404 when the object is missing', async () => {
    const { env } = fakeEnv()
    const res = await handleGetMedia(KEY, env)
    expect(res.status).toBe(404)
  })

  it('streams the object with its content type and cache headers', async () => {
    const media = fakeR2()
    media.get.mockResolvedValueOnce({ body: 'IMG', httpMetadata: { contentType: 'image/jpeg' } })
    const { env } = fakeEnv(undefined, media)
    const res = await handleGetMedia(KEY, env)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('image/jpeg')
    expect(res.headers.get('Cache-Control')).toContain('immutable')
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(await res.text()).toBe('IMG')
  })
})
