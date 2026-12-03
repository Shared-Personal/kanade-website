import { useState, useEffect } from 'react'
import type { Event } from '../data/events/types'
import { fetchRemoteEvents } from '../data/remoteEvents'
import { getInitialData, thawClock } from '../data/initialData'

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

/**
 * A prerendered page starts from the events it was built with, so the first
 * render matches its HTML; the fetch then brings them up to date.
 */
function initialState(): RemoteEventsState {
  const initial = getInitialData()
  return initial ? { status: 'success', events: initial.remoteEvents } : { status: 'loading' }
}

export function useRemoteEvents(): RemoteEventsState {
  const [state, setState] = useState<RemoteEventsState>(initialState)

  useEffect(() => {
    // Effects run after hydration: from here on, event status follows the real clock.
    // The state update below re-renders with it.
    thawClock()
    let cancelled = false
    getRemoteEvents()
      .then(events => {
        if (!cancelled) setState({ status: 'success', events })
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const error = err instanceof Error ? err.message : 'Unknown error'
          // Remote events failure is non-fatal — static events still render.
          // A prerendered page keeps the events it was built with (re-rendered on the live clock).
          const initial = getInitialData()
          setState(initial ? { status: 'success', events: initial.remoteEvents } : { status: 'error', error })
          console.warn('[useRemoteEvents] Failed to load remote events:', error)
        }
      })
    return () => { cancelled = true }
  }, [])

  return state
}
