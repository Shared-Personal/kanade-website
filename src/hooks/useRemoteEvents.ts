import { useState, useEffect } from 'react'
import type { Event } from '../data/events/types'
import { fetchRemoteEvents } from '../data/remoteEvents'

export type RemoteEventsState =
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | { status: 'success'; events: Event[] }

// Module-level promise memo: Events, EventPage, and Admin all mount this hook,
// and SPA navigation remounts pages — without this each mount refires GET /api/events.
// Failed fetches clear the cache so the next mount retries.
let eventsPromise: Promise<Event[]> | null = null

function getRemoteEvents(): Promise<Event[]> {
  if (!eventsPromise) {
    eventsPromise = fetchRemoteEvents().catch((err: unknown) => {
      eventsPromise = null
      throw err
    })
  }
  return eventsPromise
}

/** Test-only escape hatch. */
export function clearRemoteEventsCache() {
  eventsPromise = null
}

export function useRemoteEvents(): RemoteEventsState {
  const [state, setState] = useState<RemoteEventsState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    getRemoteEvents()
      .then(events => {
        if (!cancelled) setState({ status: 'success', events })
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const error = err instanceof Error ? err.message : 'Unknown error'
          setState({ status: 'error', error })
          // Remote events failure is non-fatal — static events still render
          console.warn('[useRemoteEvents] Failed to load remote events:', error)
        }
      })
    return () => { cancelled = true }
  }, [])

  return state
}
