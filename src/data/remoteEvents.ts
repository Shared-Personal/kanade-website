import type { Event } from './events/types'
import { API_URL } from './config'

/**
 * Remote (D1) event IDs are offset by this value to avoid collisions with
 * static event IDs, which are small hand-assigned integers (currently 1–6).
 */
export const STATIC_IDS_RESERVED_BELOW = 10_000

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapRemoteEvent(raw: any): Event {
  return {
    id: (raw.id as number) + STATIC_IDS_RESERVED_BELOW,
    slug: raw.slug as string,
    title: raw.title as string,
    date: raw.date as string,
    time: raw.time as string,
    endTime: raw.endTime as string | undefined,
    venue: (raw.venue as string) ?? '',
    world: (raw.world as string) ?? '',
    description: (raw.description as string) ?? '',
    fullDescription: raw.fullDescription as string | undefined,
    ticketLink: raw.ticketLink as string | undefined,
    twitterLink: raw.twitterLink as string | undefined,
    streamLink: raw.streamLink as string | undefined,
    bannerImage: raw.bannerImage as string | undefined,
    bannerPosition: raw.bannerPosition as string | undefined,
    posterImage: raw.posterImage as string | undefined,
    memberIds: Array.isArray(raw.memberIds) ? (raw.memberIds as number[]) : undefined,
    tags: Array.isArray(raw.tags) ? (raw.tags as string[]) : [],
    screenshots: Array.isArray(raw.screenshots)
      ? (raw.screenshots as Array<{ src: string; caption?: string }>)
      : undefined,
  }
}

export async function fetchRemoteEvents(): Promise<Event[]> {
  const res = await fetch(`${API_URL}/events`)
  if (!res.ok) throw new Error(`Failed to fetch remote events: ${res.status}`)
  const data = await res.json() as unknown[]
  return data.map(mapRemoteEvent)
}
