import { describe, it, expect } from 'vitest'
import { requireApiKey } from '../auth'
import type { Env } from '../types'

const env = {
  BOT_API_KEY: 'test-secret',
  CORS_ORIGIN: 'https://example.com',
  DB: null,
} as unknown as Env

function request(key?: string): Request {
  return new Request('https://api.example.com/api/events', {
    headers: key !== undefined ? { 'X-API-Key': key } : {},
  })
}

describe('requireApiKey', () => {
  it('returns null when the key matches', () => {
    expect(requireApiKey(request('test-secret'), env)).toBeNull()
  })

  it('returns 401 with CORS headers when the key is wrong or missing', async () => {
    for (const req of [request('wrong'), request(''), request()]) {
      const res = requireApiKey(req, env)
      expect(res?.status).toBe(401)
      expect(res?.headers.get('Access-Control-Allow-Origin')).toBe('https://example.com')
      expect(await res?.json()).toEqual({ error: 'Unauthorized' })
    }
  })
})
