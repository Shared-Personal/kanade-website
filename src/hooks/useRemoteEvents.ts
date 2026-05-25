import { useState, useEffect } from 'react'
import type { Event } from '../data/events/types'
import { fetchRemoteEvents } from '../data/remoteEvents'

export type RemoteEventsState =
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | { status: 'success'; events: Event[] }

export function useRemoteEvents(): RemoteEventsState {
  const [state, setState] = useState<RemoteEventsState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    fetchRemoteEvents()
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
