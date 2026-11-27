import { describe, it, expect, vi } from 'vitest'
import worker from '../index'
import { fakeDb, fakeEnv, fakeR2, authedRequest, adminRequest, API_ORIGIN } from './fakes'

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

  it('answers HEAD like GET, with the same status and headers but no body', async () => {
    const { env } = fakeEnv(fakeDb())
    const res = await worker.fetch(new Request(`${API_ORIGIN}/api/events`, { method: 'HEAD' }), env)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('application/json')
    expect(await res.text()).toBe('')
  })

  it('answers HEAD on /media/ like GET', async () => {
    const media = fakeR2()
    media.get.mockResolvedValueOnce({ body: 'IMG', httpMetadata: { contentType: 'image/png' } })
    const { env } = fakeEnv(undefined, media)
    const res = await worker.fetch(
      new Request(`${API_ORIGIN}/media/events/123e4567-e89b-12d3-a456-426614174000.png`, { method: 'HEAD' }),
      env,
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('image/png')
    expect(await res.text()).toBe('')
  })

  it('still rejects HEAD on routes that have no GET', async () => {
    const { env } = fakeEnv()
    const res = await worker.fetch(new Request(`${API_ORIGIN}/api/contact`, { method: 'HEAD' }), env)
    expect(res.status).toBe(405)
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

describe('site rebuild scheduling', () => {
  const DELETE_PATH = '/api/events/by-discord/1234567890123456789'
  /** A row the delete handler can find; null image columns mean no R2 clean-up. */
  const existingEvent = () => fakeDb([{ id: 1, poster_image: null, banner_image: null, screenshots: null }])

  function fakeCtx() {
    const waitUntil = vi.fn()
    const ctx = { waitUntil, passThroughOnException: vi.fn() } as unknown as ExecutionContext
    return { ctx, waitUntil }
  }

  it('schedules a rebuild after a successful event delete', async () => {
    const { env } = fakeEnv(existingEvent())
    const { ctx, waitUntil } = fakeCtx()
    const res = await worker.fetch(authedRequest(DELETE_PATH, { method: 'DELETE' }), env, ctx)
    expect(res.status).toBe(200)
    expect(waitUntil).toHaveBeenCalledOnce()
  })

  it('does not schedule a rebuild when the write fails', async () => {
    const { env } = fakeEnv(fakeDb([null]))
    const { ctx, waitUntil } = fakeCtx()
    const res = await worker.fetch(authedRequest(DELETE_PATH, { method: 'DELETE' }), env, ctx)
    expect(res.status).toBe(404)
    expect(waitUntil).not.toHaveBeenCalled()
  })

  it('does not schedule a rebuild for an unauthenticated write', async () => {
    const { env } = fakeEnv()
    const { ctx, waitUntil } = fakeCtx()
    const res = await worker.fetch(new Request(`${API_ORIGIN}${DELETE_PATH}`, { method: 'DELETE' }), env, ctx)
    expect(res.status).toBe(401)
    expect(waitUntil).not.toHaveBeenCalled()
  })

  it('does not schedule a rebuild for reads', async () => {
    const { env } = fakeEnv()
    const { ctx, waitUntil } = fakeCtx()
    await worker.fetch(new Request(`${API_ORIGIN}/api/events`), env, ctx)
    expect(waitUntil).not.toHaveBeenCalled()
  })

  it('still answers a successful write when called without a context', async () => {
    const { env } = fakeEnv(existingEvent())
    const res = await worker.fetch(authedRequest(DELETE_PATH, { method: 'DELETE' }), env)
    expect(res.status).toBe(200)
  })
})

describe('key separation at the routes', () => {
  it('auth-check accepts the admin key and refuses the bot key', async () => {
    const { env } = fakeEnv()
    expect((await worker.fetch(adminRequest('/api/auth-check'), env)).status).toBe(200)
    expect((await worker.fetch(authedRequest('/api/auth-check'), env)).status).toBe(401)
  })

  it('the admin key cannot create, delete or upload', async () => {
    const { env } = fakeEnv()
    const attempts = [
      adminRequest('/api/events', { method: 'POST', body: '{}' }),
      adminRequest('/api/events/by-discord/1', { method: 'DELETE' }),
      adminRequest('/api/media', { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: 'x' }),
    ]
    for (const req of attempts) expect((await worker.fetch(req, env)).status).toBe(401)
  })

  it('the bot key cannot use the admin PATCH route', async () => {
    const { env } = fakeEnv()
    const req = authedRequest('/api/events/some-slug', { method: 'PATCH', body: '{"venue":"x"}' })
    expect((await worker.fetch(req, env)).status).toBe(401)
  })
})
