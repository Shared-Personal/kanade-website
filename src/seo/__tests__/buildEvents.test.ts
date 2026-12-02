import { describe, it, expect, vi } from 'vitest'
import type { Event } from '../../data/events/types'
import { loadBuildEvents, mergeBuildEvents } from '../buildEvents'

const ev = (slug: string, time = '21:00 JST'): Event => ({
  id: 1, slug, title: slug, date: '2026-01-01', time,
  venue: 'v', world: 'w', description: 'd', tags: [],
})

const row = (id: number, slug: string, time = '21:00') => ({
  id, slug, source: 'bot', title: slug, date: '2026-12-01', time, tags: [],
})

const respond = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch

describe('mergeBuildEvents', () => {
  it('appends remote events after static ones', () => {
    const { events, skipped } = mergeBuildEvents([ev('static-one')], [ev('remote-one')])
    expect(events.map(e => e.slug)).toEqual(['static-one', 'remote-one'])
    expect(skipped).toEqual([])
  })

  it('keeps the static event when a remote one has the same slug', () => {
    const remote = { ...ev('same'), title: 'remote copy' }
    const { events } = mergeBuildEvents([ev('same')], [remote])
    expect(events).toHaveLength(1)
    expect(events[0].title).toBe('same')
  })

  it('leaves out a bot copy of a static event announced in the same post on X', () => {
    const post = 'https://x.com/kanade/status/1'
    const { events } = mergeBuildEvents(
      [{ ...ev('static-live'), twitterLink: post }],
      [{ ...ev('bot-live'), twitterLink: post }, ev('other')],
    )
    expect(events.map(e => e.slug)).toEqual(['static-live', 'other'])
  })

  it('skips remote events that cannot be prerendered instead of throwing', () => {
    const { events, skipped } = mergeBuildEvents([], [ev('奏-2026-11-14'), ev('tba', 'TBA'), ev('ok-one')])
    expect(events.map(e => e.slug)).toEqual(['ok-one'])
    expect(skipped).toHaveLength(2)
    expect(skipped[0]).toMatch(/not URL-safe/)
    expect(skipped[1]).toMatch(/no H:MM start time/)
  })

  it('drops a duplicate remote slug after the first', () => {
    const { events } = mergeBuildEvents([], [ev('dup'), ev('dup')])
    expect(events).toHaveLength(1)
  })
})

describe('loadBuildEvents', () => {
  it('merges fetched remote events with the static list', async () => {
    const warn = vi.fn()
    const events = await loadBuildEvents([ev('static-one')], 'https://api.test/api/events', warn,
      respond([row(5, 'bot-event-2026-12-01')]))
    expect(events.map(e => e.slug)).toEqual(['static-one', 'bot-event-2026-12-01'])
    expect(warn).not.toHaveBeenCalled()
  })

  it('warns about each skipped remote event', async () => {
    const warn = vi.fn()
    await loadBuildEvents([], 'https://api.test/api/events', warn, respond([row(5, '奏-2026-12-01')]))
    expect(warn).toHaveBeenCalledOnce()
    expect(warn.mock.calls[0][0]).toMatch(/skipping remote event .*not URL-safe/)
  })

  it('falls back to static events when the API returns an error status', async () => {
    const warn = vi.fn()
    const events = await loadBuildEvents([ev('static-one')], 'https://api.test/api/events', warn, respond({}, 503))
    expect(events.map(e => e.slug)).toEqual(['static-one'])
    expect(warn.mock.calls[0][0]).toMatch(/static events only/)
  })

  it('falls back to static events when the request throws', async () => {
    const warn = vi.fn()
    const failing = vi.fn(async () => { throw new Error('offline') }) as unknown as typeof fetch
    const events = await loadBuildEvents([ev('static-one')], 'https://api.test/api/events', warn, failing)
    expect(events.map(e => e.slug)).toEqual(['static-one'])
    expect(warn.mock.calls[0][0]).toMatch(/offline/)
  })

  it('falls back to static events when the body is not an array', async () => {
    const warn = vi.fn()
    const events = await loadBuildEvents([ev('static-one')], 'https://api.test/api/events', warn, respond({ error: 'x' }))
    expect(events.map(e => e.slug)).toEqual(['static-one'])
    expect(warn).toHaveBeenCalledOnce()
  })
})
