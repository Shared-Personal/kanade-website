import { describe, it, expect, vi } from 'vitest'
import { proxyToWorker, toUpstreamRequest, WORKER_ORIGIN } from '../apiProxy'

const SITE = 'https://ff14-kanade.jp'

describe('toUpstreamRequest', () => {
  it('moves the request onto the worker origin, keeping path and query', () => {
    const req = toUpstreamRequest(new Request(`${SITE}/api/events/kanade-shurei?x=1&y=2`))
    expect(req.url).toBe(`${WORKER_ORIGIN}/api/events/kanade-shurei?x=1&y=2`)
  })

  it('keeps method, headers and body', async () => {
    const req = toUpstreamRequest(new Request(`${SITE}/api/events/a`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': 'secret', 'CF-Connecting-IP': '203.0.113.7' },
      body: JSON.stringify({ venue: 'v' }),
    }))
    expect(req.method).toBe('PATCH')
    expect(req.headers.get('X-API-Key')).toBe('secret')
    expect(req.headers.get('CF-Connecting-IP')).toBe('203.0.113.7')
    expect(await req.json()).toEqual({ venue: 'v' })
  })
})

describe('proxyToWorker', () => {
  it('uses the service binding when one is bound', async () => {
    const binding = { fetch: vi.fn(async (r: Request) => new Response(`bound ${new URL(r.url).pathname}`)) }
    const fallback = vi.fn<typeof fetch>()
    const res = await proxyToWorker(new Request(`${SITE}/api/events`), binding, fallback)
    expect(await res.text()).toBe('bound /api/events')
    expect(binding.fetch).toHaveBeenCalledOnce()
    expect(fallback).not.toHaveBeenCalled()
  })

  it('falls back to a public fetch of the worker URL without a binding', async () => {
    const fallback = vi.fn<typeof fetch>(async () => new Response('[]', { status: 200 }))
    const res = await proxyToWorker(new Request(`${SITE}/api/events`), undefined, fallback)
    expect(res.status).toBe(200)
    const sent = fallback.mock.calls[0][0] as Request
    expect(sent.url).toBe(`${WORKER_ORIGIN}/api/events`)
  })

  it('returns the worker response unchanged, including error statuses', async () => {
    const binding = { fetch: async () => new Response('Unauthorized', { status: 401 }) }
    const res = await proxyToWorker(new Request(`${SITE}/api/auth-check`), binding)
    expect(res.status).toBe(401)
    expect(await res.text()).toBe('Unauthorized')
  })
})
