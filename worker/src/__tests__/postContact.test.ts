import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest'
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

const WEBHOOK = 'https://discord.com/api/webhooks/1/x'

// One fake per outside service; the global fetch routes to them by URL.
let siteverify: Mock<() => Promise<Response>>
let resend: Mock<() => Promise<Response>>
let discord: Mock<() => Promise<Response>>
let limit: Mock<(opts: { key: string }) => Promise<{ success: boolean }>>
let env: Env

beforeEach(() => {
  siteverify = vi.fn(async () => Response.json({ success: true }))
  resend = vi.fn(async () => Response.json({ id: 'e1' }))
  discord = vi.fn(async () => new Response(null, { status: 204 }))
  limit = vi.fn(async () => ({ success: true }))
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.startsWith('https://challenges.cloudflare.com/')) return siteverify()
    if (url.startsWith('https://api.resend.com/')) return resend()
    if (url.startsWith('https://discord.com/')) return discord()
    throw new Error(`unexpected fetch ${url}`)
  }))
  vi.spyOn(console, 'error').mockImplementation(() => {})
  env = {
    CORS_ORIGIN: 'https://example.com',
    TURNSTILE_SECRET_KEY: 'secret',
    RESEND_API_KEY: 're_test',
    CONTACT_DISCORD_WEBHOOK: WEBHOOK,
    CONTACT_LIMITER: { limit },
  } as unknown as Env
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function post(body: unknown): Promise<Response> {
  return worker.fetch(new Request('https://api.example.com/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.7' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }), env)
}

describe('POST /api/contact', () => {
  it('verifies the token and delivers to Discord and email', async () => {
    const res = await post(valid)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(siteverify).toHaveBeenCalledTimes(1)
    expect(discord).toHaveBeenCalledTimes(1)
    expect(resend).toHaveBeenCalledTimes(1)
    expect(limit).toHaveBeenCalledWith({ key: '203.0.113.7' })
  })

  it('only allows POST', async () => {
    const res = await worker.fetch(new Request('https://api.example.com/api/contact'), env)
    expect(res.status).toBe(405)
  })

  it('returns 429 when the IP is over the limit, before anything else', async () => {
    limit.mockResolvedValueOnce({ success: false })
    expect((await post(valid)).status).toBe(429)
    expect(siteverify).not.toHaveBeenCalled()
    expect(discord).not.toHaveBeenCalled()
  })

  it('rejects bodies over 16 KB', async () => {
    expect((await post({ ...valid, message: 'a'.repeat(17_000) })).status).toBe(413)
    expect(discord).not.toHaveBeenCalled()
  })

  it('rejects invalid JSON', async () => {
    expect((await post('{nope')).status).toBe(400)
  })

  it('pretends to succeed for bots that fill the honeypot', async () => {
    const res = await post({ ...valid, website: 'http://spam.example' })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(siteverify).not.toHaveBeenCalled()
    expect(discord).not.toHaveBeenCalled()
    expect(resend).not.toHaveBeenCalled()
  })

  it('returns 400 for invalid fields without calling siteverify', async () => {
    expect((await post({ ...valid, characterName: 'Kanade' })).status).toBe(400)
    expect(siteverify).not.toHaveBeenCalled()
  })

  it('returns 403 when Turnstile rejects the token', async () => {
    siteverify.mockResolvedValueOnce(Response.json({ success: false }))
    expect((await post(valid)).status).toBe(403)
    expect(discord).not.toHaveBeenCalled()
    expect(resend).not.toHaveBeenCalled()
  })

  it('returns 502 when siteverify is unreachable', async () => {
    siteverify.mockRejectedValueOnce(new Error('network'))
    expect((await post(valid)).status).toBe(502)
    expect(discord).not.toHaveBeenCalled()
  })

  it('succeeds if at least one channel delivered', async () => {
    discord.mockResolvedValueOnce(new Response('down', { status: 500 }))
    expect((await post(valid)).status).toBe(200)
    expect(resend).toHaveBeenCalledTimes(1)
  })

  it('returns 502 with a generic message when every channel fails', async () => {
    discord.mockResolvedValueOnce(new Response('down', { status: 500 }))
    resend.mockResolvedValueOnce(new Response('down', { status: 500 }))
    const res = await post(valid)
    expect(res.status).toBe(502)
    expect(await res.json()).toEqual({ error: 'Could not send' })
  })

  it('returns 502 when no channel is configured, rather than dropping the message', async () => {
    env = { ...env, RESEND_API_KEY: undefined, CONTACT_DISCORD_WEBHOOK: undefined } as Env
    expect((await post(valid)).status).toBe(502)
  })

  it('works without a limiter binding (local dev)', async () => {
    env = { ...env, CONTACT_LIMITER: undefined } as Env
    expect((await post(valid)).status).toBe(200)
  })
})

describe('POST /api/contact hostname and size guards', () => {
  it('refuses a token from another hostname when TURNSTILE_HOSTNAMES is set, and sends nothing', async () => {
    env = { ...env, TURNSTILE_HOSTNAMES: 'ff14-kanade.jp' } as Env
    siteverify.mockImplementation(async () => Response.json({ success: true, hostname: 'evil.example' }))
    const res = await post(valid)
    expect(res.status).toBe(403)
    expect(resend).not.toHaveBeenCalled()
    expect(discord).not.toHaveBeenCalled()
  })

  it('accepts a token from the configured hostname', async () => {
    env = { ...env, TURNSTILE_HOSTNAMES: 'ff14-kanade.jp' } as Env
    siteverify.mockImplementation(async () => Response.json({ success: true, hostname: 'ff14-kanade.jp' }))
    expect((await post(valid)).status).toBe(200)
  })

  it('rejects an oversized chunked body with 413 before Turnstile or delivery', async () => {
    const chunk = new TextEncoder().encode('x'.repeat(8 * 1024))
    let sent = 0
    const body = new ReadableStream<Uint8Array>({
      pull(c) { if (sent++ < 10) c.enqueue(chunk); else c.close() },
    })
    const res = await worker.fetch(new Request('https://api.example.com/api/contact', {
      method: 'POST', body, duplex: 'half', headers: { 'CF-Connecting-IP': '203.0.113.7' },
    } as RequestInit), env)
    expect(res.status).toBe(413)
    expect(siteverify).not.toHaveBeenCalled()
  })
})
