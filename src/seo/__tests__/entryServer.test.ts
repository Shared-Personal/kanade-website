import { afterEach, describe, it, expect } from 'vitest'
import { render } from '../../entry-server'
import { events } from '../../data/events'
import { members } from '../../data/members'
import type { Event } from '../../data/events/types'
import { INITIAL_DATA_ID, setInitialData } from '../../data/initialData'

const staticEvent = events[0]

const workerEvent: Event = {
  id: 9001, slug: 'worker-only-concert', title: 'Worker Only Concert', date: '2026-12-20', time: '21:00 JST',
  venue: 'Somewhere', world: 'Mana', description: 'Only the worker knows about this one.', tags: [],
}

const data = (remoteEvents: Event[] = [], renderedAt = Date.UTC(2026, 11, 3)) => ({ renderedAt, remoteEvents })

afterEach(() => setInitialData(null))

describe('render (build-time prerender)', () => {
  it('writes the event page content into the HTML', async () => {
    const { html } = await render(`/events/${staticEvent.slug}`, data())
    expect(html).toContain(staticEvent.title)
    expect(html).not.toContain('イベントが見つかりません')
  })

  it('renders a worker-only event from the build data instead of "not found"', async () => {
    const { html, dataScript } = await render(`/events/${workerEvent.slug}`, data([workerEvent]))
    expect(html).toContain(workerEvent.title)
    expect(dataScript).toContain(`id="${INITIAL_DATA_ID}"`)
    expect(dataScript).toContain(workerEvent.slug)
  })

  it('judges event status by the build time, not the wall clock', async () => {
    // Rendered before the event: upcoming. Rendered after: past.
    const before = await render(`/events/${workerEvent.slug}`, data([workerEvent], Date.UTC(2026, 11, 1)))
    const after = await render(`/events/${workerEvent.slug}`, data([workerEvent], Date.UTC(2027, 0, 1)))
    expect(before.html).not.toEqual(after.html)
  })

  it('writes a member profile with their bio and performances into the HTML', async () => {
    const ram = members.find(m => m.name === 'Ram Minakaze')!
    const { html } = await render('/members/ram-minakaze', data())
    expect(html).toContain(ram.name)
    expect(html).toContain(ram.bioJa)
    // Ram (id 13) performs in the static event "umi-no-soko-ne-iro".
    expect(html).toContain('href="/events/umi-no-soko-ne-iro"')
    expect(html).not.toContain('メンバーが見つかりません')
  })

  it('cannot close its <script> tag from event text', async () => {
    const sneaky = { ...workerEvent, title: '</script><script>alert(1)</script>' }
    const { dataScript } = await render('/', data([sneaky]))
    expect(dataScript.match(/<\/script>/g)).toHaveLength(1)
  })
})
