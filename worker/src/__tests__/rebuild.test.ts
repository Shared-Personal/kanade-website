import { describe, it, expect, vi, afterEach } from 'vitest'
import { isEventWrite, triggerSiteRebuild } from '../rebuild'
import { fakeEnv } from './fakes'

const HOOK = 'https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/secret-id'

afterEach(() => vi.restoreAllMocks())

describe('isEventWrite', () => {
  it('matches every event-changing route', () => {
    expect(isEventWrite('POST', '/api/events')).toBe(true)
    expect(isEventWrite('PATCH', '/api/events/some-slug')).toBe(true)
    expect(isEventWrite('PATCH', '/api/events/by-discord/123')).toBe(true)
    expect(isEventWrite('DELETE', '/api/events/by-discord/123')).toBe(true)
  })

  it('ignores reads and other routes', () => {
    expect(isEventWrite('GET', '/api/events')).toBe(false)
    expect(isEventWrite('GET', '/api/events/some-slug')).toBe(false)
    expect(isEventWrite('OPTIONS', '/api/events')).toBe(false)
    expect(isEventWrite('POST', '/api/media')).toBe(false)
    expect(isEventWrite('POST', '/api/contact')).toBe(false)
    expect(isEventWrite('POST', '/api/eventsx')).toBe(false)
  })
})

describe('triggerSiteRebuild', () => {
  it('does nothing when no hook is configured', async () => {
    const { env } = fakeEnv()
    const fetchImpl = vi.fn()
    await triggerSiteRebuild(env, fetchImpl as unknown as typeof fetch)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('POSTs to the hook', async () => {
    const { env } = fakeEnv()
    env.PAGES_DEPLOY_HOOK = HOOK
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 200 }))
    await triggerSiteRebuild(env, fetchImpl as unknown as typeof fetch)
    expect(fetchImpl).toHaveBeenCalledWith(HOOK, { method: 'POST' })
  })

  it('logs a failed status without the hook URL and does not throw', async () => {
    const { env } = fakeEnv()
    env.PAGES_DEPLOY_HOOK = HOOK
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const fetchImpl = vi.fn(async () => new Response('', { status: 500 }))
    await expect(triggerSiteRebuild(env, fetchImpl as unknown as typeof fetch)).resolves.toBeUndefined()
    expect(error).toHaveBeenCalledOnce()
    expect(JSON.stringify(error.mock.calls)).not.toContain('secret-id')
  })

  it('logs a network error without the hook URL and does not throw', async () => {
    const { env } = fakeEnv()
    env.PAGES_DEPLOY_HOOK = HOOK
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const fetchImpl = vi.fn(async () => { throw new Error('network down') })
    await expect(triggerSiteRebuild(env, fetchImpl as unknown as typeof fetch)).resolves.toBeUndefined()
    expect(error).toHaveBeenCalledOnce()
    expect(JSON.stringify(error.mock.calls)).not.toContain('secret-id')
  })
})
