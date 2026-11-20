import type { Event, EventScreenshot } from './events/types'
import { API_URL } from './config'

/**
 * Remote (D1) event IDs are offset by this value to avoid collisions with
 * static event IDs, which are small hand-assigned integers.
 */
export const STATIC_IDS_RESERVED_BELOW = 10_000

const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined)

function strArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
}

function screenshots(v: unknown): EventScreenshot[] | undefined {
  if (!Array.isArray(v)) return undefined
  return v
    .filter((s): s is { src: string; caption?: unknown } =>
      typeof s === 'object' && s !== null && typeof (s as { src?: unknown }).src === 'string')
    .map(s => ({ src: s.src, caption: str(s.caption) }))
}

/** Maps one API row to an Event. Throws if required fields are missing or mistyped. */
export function mapRemoteEvent(raw: unknown): Event {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('Remote event is not an object')
  }
  const r = raw as Record<string, unknown>
  const slug  = str(r.slug)
  const title = str(r.title)
  const date  = str(r.date)
  const time  = str(r.time)
  if (typeof r.id !== 'number' || !Number.isFinite(r.id) || !slug || !title || !date || !time) {
    throw new Error(`Remote event missing required fields (slug=${String(r.slug)})`)
  }
  return {
    id: r.id + STATIC_IDS_RESERVED_BELOW,
    slug,
    title,
    date,
    time,
    endTime: str(r.endTime),
    venue: str(r.venue) ?? '',
    world: str(r.world) ?? '',
    description: str(r.description) ?? '',
    fullDescription: str(r.fullDescription),
    ticketLink: str(r.ticketLink),
    twitterLink: str(r.twitterLink),
    streamLink: str(r.streamLink),
    bannerImage: str(r.bannerImage),
    bannerPosition: str(r.bannerPosition),
    posterImage: str(r.posterImage),
    memberIds: Array.isArray(r.memberIds)
      ? r.memberIds.filter((n): n is number => typeof n === 'number')
      : undefined,
    tags: strArray(r.tags),
    screenshots: screenshots(r.screenshots),
  }
}

/** Maps an API list response, skipping (and logging) malformed rows instead of crashing the page. */
export function mapRemoteEvents(data: unknown): Event[] {
  if (!Array.isArray(data)) throw new Error('Remote events response is not an array')
  const events: Event[] = []
  for (const raw of data) {
    try {
      events.push(mapRemoteEvent(raw))
    } catch (err) {
      console.warn('[remoteEvents] Skipping malformed event:', err instanceof Error ? err.message : err)
    }
  }
  return events
}

export async function fetchRemoteEvents(): Promise<Event[]> {
  const res = await fetch(`${API_URL}/events`)
  if (!res.ok) throw new Error(`Failed to fetch remote events: ${res.status}`)
  return mapRemoteEvents(await res.json())
}
