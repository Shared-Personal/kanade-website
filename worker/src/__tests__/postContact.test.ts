import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import worker from '../index'
import type { Env } from '../types'

const valid = {
  characterName: 'Kanade Hoshino',
  world: 'Chocobo',
  email: '',
  wantsReply: false,
  subject: 'Fan Message',
  message: 'Hello!',
  website: '',
  turnstileToken: 'tok',
}

let send: ReturnType<typeof vi.fn>
let siteverify: ReturnType<typeof vi.fn>
let limit: ReturnType<typeof vi.fn>
let env: Env

beforeEach(() => {
  send = vi.fn(async () => ({ messageId: 'm1' }))
  siteverify = vi.fn(async () => Response.json({ success: true }))
  limit = vi.fn(async () => ({ success: true }))
  vi.stubGlobal('fetch', siteverify)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  env = {
    CORS_ORIGIN: 'https://example.com',
    CONTACT_EMAIL: { send },
    TURNSTILE_SECRET_KEY: 'secret',
    CONTACT_LIMITER: { limit },
  } as unknown as Env
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function post(body: unknown, init: RequestInit = {}): Promise<Response> {
  return worker.fetch(new Request('https://api.example.com/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.7' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    ...init,
  }), env)
}

describe('POST /api/contact', () => {
  it('verifies the token and sends one email', async () => {
    const res = await post(valid)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(siteverify).toHaveBeenCalledTimes(1)
    expect(send).toHaveBeenCalledTimes(1)
    expect(limit).toHaveBeenCalledWith({ key: '203.0.113.7' })
  })

  it('only allows POST', async () => {
    const res = await worker.fetch(new Request('https://api.example.com/api/contact'), env)
    expect(res.status).toBe(405)
  })

  it('returns 429 when the IP is over the limit, before anything else', async () => {
    limit.mockResolvedValueOnce({ success: false })
    const res = await post(valid)
    expect(res.status).toBe(429)
    expect(siteverify).not.toHaveBeenCalled()
    expect(send).not.toHaveBeenCalled()
  })

  it('rejects bodies over 16 KB', async () => {
    const res = await post({ ...valid, message: 'a'.repeat(17_000) })
    expect(res.status).toBe(413)
    expect(send).not.toHaveBeenCalled()
  })

  it('rejects invalid JSON', async () => {
    expect((await post('{nope')).status).toBe(400)
  })

  it('pretends to succeed for bots that fill the honeypot', async () => {
    const res = await post({ ...valid, website: 'http://spam.example' })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(siteverify).not.toHaveBeenCalled()
    expect(send).not.toHaveBeenCalled()
  })

  it('returns 400 for invalid fields without calling siteverify', async () => {
    const res = await post({ ...valid, characterName: 'Kanade' })
    expect(res.status).toBe(400)
    expect(siteverify).not.toHaveBeenCalled()
  })

  it('returns 403 when Turnstile rejects the token', async () => {
    siteverify.mockResolvedValueOnce(Response.json({ success: false }))
    const res = await post(valid)
    expect(res.status).toBe(403)
    expect(send).not.toHaveBeenCalled()
  })

  it('returns 502 when siteverify is unreachable', async () => {
    siteverify.mockRejectedValueOnce(new Error('network'))
    expect((await post(valid)).status).toBe(502)
    expect(send).not.toHaveBeenCalled()
  })

  it('returns 502 with a generic message when sending fails', async () => {
    send.mockRejectedValueOnce(Object.assign(new Error('boom'), { code: 'E_DELIVERY_FAILED' }))
    const res = await post(valid)
    expect(res.status).toBe(502)
    expect(JSON.stringify(await res.json())).not.toContain('E_DELIVERY_FAILED')
  })

  it('works without a limiter binding (local dev)', async () => {
    env = { ...env, CONTACT_LIMITER: undefined } as Env
    expect((await post(valid)).status).toBe(200)
  })
})
