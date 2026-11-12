import { describe, it, expect } from 'vitest'
import worker from '../index'
import { fakeDb, fakeEnv, fakeR2, authedRequest, API_ORIGIN } from './fakes'

describe('router', () => {
  it('rejects malformed Discord refs with 400', async () => {
    const { env } = fakeEnv()
    const res = await worker.fetch(authedRequest('/api/events/by-discord/abc', { method: 'DELETE' }), env)
    expect(res.status).toBe(400)
  })

  it('routes DELETE /api/events/by-discord/:ref', async () => {
    const { env } = fakeEnv(fakeDb([null]))
    const res = await worker.fetch(authedRequest('/api/events/by-discord/1234567890123456789', { method: 'DELETE' }), env)
    expect(res.status).toBe(404) // reached the handler; no such event
  })

  it('returns 405 for unsupported methods on by-discord', async () => {
    const { env } = fakeEnv()
    const res = await worker.fetch(authedRequest('/api/events/by-discord/1', { method: 'GET' }), env)
    expect(res.status).toBe(405)
  })

  it('routes POST /api/media', async () => {
    const { env } = fakeEnv()
    const res = await worker.fetch(authedRequest('/api/media', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'x' }), env)
    expect(res.status).toBe(415)
  })

  it('serves GET /media/<key> and 404s on malformed keys without touching R2', async () => {
    const media = fakeR2()
    const { env } = fakeEnv(undefined, media)
    const bad = await worker.fetch(new Request(`${API_ORIGIN}/media/../../secret`), env)
    expect(bad.status).toBe(404)
    expect(media.get).not.toHaveBeenCalled()

    const missing = await worker.fetch(new Request(`${API_ORIGIN}/media/events/123e4567-e89b-12d3-a456-426614174000.png`), env)
    expect(missing.status).toBe(404)
    expect(media.get).toHaveBeenCalledOnce()
  })

  it('404s on malformed percent-escapes in media paths instead of throwing', async () => {
    const { env } = fakeEnv()
    const res = await worker.fetch(new Request(`${API_ORIGIN}/media/%E0%A4%A`), env)
    expect(res.status).toBe(404)
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff')
  })

  it('decodes percent-encoded slugs before looking them up', async () => {
    const db = fakeDb([null])
    const { env } = fakeEnv(db)
    await worker.fetch(new Request(`${API_ORIGIN}/api/events/${encodeURIComponent('奏-2026-11-14')}`), env)
    expect(db.calls[0].args).toEqual(['奏-2026-11-14'])
  })

  it('returns a generic 500 with no internal details when a handler throws', async () => {
    const { env } = fakeEnv()
    ;(env as { DB: unknown }).DB = { prepare() { throw new Error('secret internals') } }
    const res = await worker.fetch(new Request(`${API_ORIGIN}/api/events`), env)
    expect(res.status).toBe(500)
    expect(await res.text()).not.toContain('secret internals')
  })

  it('sends security headers on JSON responses', async () => {
    const { env } = fakeEnv()
    const res = await worker.fetch(new Request(`${API_ORIGIN}/api/nope`), env)
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(res.headers.get('Content-Security-Policy')).toContain("default-src 'none'")
  })

  it('advertises DELETE in CORS preflight', async () => {
    const { env } = fakeEnv()
    const res = await worker.fetch(new Request(`${API_ORIGIN}/api/events`, { method: 'OPTIONS' }), env)
    expect(res.headers.get('Access-Control-Allow-Methods')).toContain('DELETE')
  })
})
