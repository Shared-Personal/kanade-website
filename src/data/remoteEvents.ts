import type { Event } from './events/types'
import { API_URL } from './config'
import { mapRemoteEvents } from './mapRemoteEvent'

export { STATIC_IDS_RESERVED_BELOW, mapRemoteEvent, mapRemoteEvents } from './mapRemoteEvent'

export async function fetchRemoteEvents(): Promise<Event[]> {
  const res = await fetch(`${API_URL}/events`)
  if (!res.ok) throw new Error(`Failed to fetch remote events: ${res.status}`)
  return mapRemoteEvents(await res.json())
}
