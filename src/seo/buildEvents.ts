// Build-time event list for the kanade-seo Vite plugin: static events plus
// whatever the worker holds, so worker events get prerendered pages too.
// Never imported by the browser bundle.
import type { Event } from '../data/events/types'
import { mapRemoteEvents } from '../data/mapRemoteEvent'
import { prerenderProblem } from './routes'

const FETCH_TIMEOUT_MS = 10_000

export interface MergedEvents {
  events: Event[]
  /** One "<slug>: <reason>" line per remote event left out. */
  skipped: string[]
}

/**
 * Static events first and always kept (a bad static slug still fails the build
 * in prerenderTargets). Remote events are added after them unless their slug is
 * already taken or they cannot be prerendered; those are skipped, not thrown,
 * so one odd bot event can never block a deploy.
 */
export function mergeBuildEvents(staticEvents: readonly Event[], remoteEvents: readonly Event[]): MergedEvents {
  const taken = new Set(staticEvents.map(e => e.slug))
  const events = [...staticEvents]
  const skipped: string[] = []
  for (const e of remoteEvents) {
    if (taken.has(e.slug)) continue
    const problem = prerenderProblem(e)
    if (problem) {
      skipped.push(`${e.slug}: ${problem}`)
      continue
    }
    taken.add(e.slug)
    events.push(e)
  }
  return { events, skipped }
}

/**
 * Fetches the worker's events and merges them with the static list. Any failure
 * (network, timeout, bad status, bad body) falls back to the static list with a
 * warning: a worker outage must not break the site build.
 */
export async function loadBuildEvents(
  staticEvents: readonly Event[],
  url: string,
  warn: (message: string) => void,
  fetchImpl: typeof fetch = fetch,
): Promise<Event[]> {
  let remote: Event[]
  try {
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })
    if (!res.ok) throw new Error(`GET ${url} returned ${res.status}`)
    remote = mapRemoteEvents(await res.json())
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err)
    warn(`could not load remote events (${reason}); building with static events only`)
    return [...staticEvents]
  }
  const { events, skipped } = mergeBuildEvents(staticEvents, remote)
  for (const line of skipped) warn(`skipping remote event ${line}`)
  return events
}
