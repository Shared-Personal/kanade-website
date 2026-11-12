import { describe, it, expect, vi } from 'vitest'
import { requireApiKey } from '../auth'
import type { Env } from '../types'

const env = {
  BOT_API_KEY: 'test-secret',
  CORS_ORIGIN: 'https://example.com',
  DB: null,
} as unknown as Env

function request(key?: string, ip = '203.0.113.7'): Request {
  const headers: Record<string, string> = { 'CF-Connecting-IP': ip }
  if (key !== undefined) headers['X-API-Key'] = key
  return new Request('https://api.example.com/api/events', { headers })
}

describe('requireApiKey', () => {
  it('returns null when the key matches', async () => {
    expect(await requireApiKey(request('test-secret'), env)).toBeNull()
  })

  it('returns 401 with CORS headers when the key is wrong or missing', async () => {
    for (const req of [request('wrong'), request(''), request(), request('test-secret-longer')]) {
      const res = await requireApiKey(req, env)
      expect(res?.status).toBe(401)
      expect(res?.headers.get('Access-Control-Allow-Origin')).toBe('https://example.com')
      expect(await res?.json()).toEqual({ error: 'Unauthorized' })
    }
  })

  it('rejects everything when the secret is not configured', async () => {
    const unset = { ...env, BOT_API_KEY: '' } as Env
    expect((await requireApiKey(request(''), unset))?.status).toBe(401)
    expect((await requireApiKey(request('anything'), unset))?.status).toBe(401)
  })

  it('returns 429 once the limiter refuses the caller IP, even with the right key', async () => {
    const limit = vi.fn().mockResolvedValue({ success: false })
    const limited = { ...env, AUTH_LIMITER: { limit } } as Env
    const res = await requireApiKey(request('test-secret'), limited)
    expect(res?.status).toBe(429)
    expect(limit).toHaveBeenCalledWith({ key: '203.0.113.7' })
  })

  it('passes through when the limiter allows the request', async () => {
    const limit = vi.fn().mockResolvedValue({ success: true })
    const allowed = { ...env, AUTH_LIMITER: { limit } } as Env
    expect(await requireApiKey(request('test-secret'), allowed)).toBeNull()
  })
})
