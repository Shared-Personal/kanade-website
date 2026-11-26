import { describe, it, expect, vi, afterEach } from 'vitest'
import { parseHostnames, verifyTurnstile, SITEVERIFY_URL } from '../contact/turnstile'

function stubFetch(response: Response | Error) {
  const fetchMock = vi.fn(async () => {
    if (response instanceof Error) throw response
    return response
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => vi.unstubAllGlobals())

describe('verifyTurnstile', () => {
  it('posts secret, token and IP to siteverify and returns success', async () => {
    const fetchMock = stubFetch(Response.json({ success: true }))
    expect(await verifyTurnstile('tok', '203.0.113.7', 'secret')).toBe(true)
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(SITEVERIFY_URL)
    const body = init.body as FormData
    expect(body.get('secret')).toBe('secret')
    expect(body.get('response')).toBe('tok')
    expect(body.get('remoteip')).toBe('203.0.113.7')
    expect(body.get('idempotency_key')).toBeTruthy()
  })

  it('returns false when Cloudflare says the token is bad', async () => {
    stubFetch(Response.json({ success: false, 'error-codes': ['invalid-input-response'] }))
    expect(await verifyTurnstile('tok', null, 'secret')).toBe(false)
  })

  it('throws when siteverify cannot be reached or errors', async () => {
    stubFetch(new Error('network'))
    await expect(verifyTurnstile('tok', null, 'secret')).rejects.toThrow()
    stubFetch(new Response('down', { status: 500 }))
    await expect(verifyTurnstile('tok', null, 'secret')).rejects.toThrow('HTTP 500')
  })

  it('throws when the secret is not configured', async () => {
    await expect(verifyTurnstile('tok', null, '')).rejects.toThrow('TURNSTILE_SECRET_KEY')
  })
})

describe('verifyTurnstile hostname check', () => {
  const site = ['ff14-kanade.jp']

  it('accepts a token issued on an allowed hostname (any case)', async () => {
    stubFetch(Response.json({ success: true, hostname: 'FF14-Kanade.jp' }))
    expect(await verifyTurnstile('tok', null, 'secret', site)).toBe(true)
  })

  it('rejects a token solved on another site that embeds our site key', async () => {
    stubFetch(Response.json({ success: true, hostname: 'evil.example' }))
    expect(await verifyTurnstile('tok', null, 'secret', site)).toBe(false)
  })

  it('rejects a successful response that names no hostname', async () => {
    stubFetch(Response.json({ success: true }))
    expect(await verifyTurnstile('tok', null, 'secret', site)).toBe(false)
  })

  it('skips the check when no hostnames are configured (local dev with test keys)', async () => {
    stubFetch(Response.json({ success: true, hostname: 'example.com' }))
    expect(await verifyTurnstile('tok', null, 'secret', [])).toBe(true)
  })
})

describe('parseHostnames', () => {
  it('splits, trims, lowercases and drops blanks', () => {
    expect(parseHostnames(' FF14-kanade.jp , www.ff14-kanade.jp,, ')).toEqual(['ff14-kanade.jp', 'www.ff14-kanade.jp'])
    expect(parseHostnames('')).toEqual([])
    expect(parseHostnames(undefined)).toEqual([])
  })
})
