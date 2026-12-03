// Data a prerendered page was built with. The browser's first render must match
// the HTML the build wrote, or hydration fails: so it starts from the same
// worker events and the same clock, and switches to live values after hydration.
import type { Event } from './events/types'

export interface InitialData {
  /** Build time, UTC ms: decides which events count as upcoming, ongoing or past. */
  renderedAt: number
  /** The worker's events at build time (built-in events are already in the bundle). */
  remoteEvents: Event[]
}

export const INITIAL_DATA_ID = 'kanade-initial-data'

let initial: InitialData | null = null
let clockFrozen = false

/** Build: set before rendering each page. Browser: set from the page before hydrating. */
export function setInitialData(data: InitialData | null): void {
  initial = data
  clockFrozen = data !== null
}

export function getInitialData(): InitialData | null {
  return initial
}

/** Reads the data the build embedded in the page, or null (dev server, admin page). */
export function readInitialDataFromPage(): InitialData | null {
  const el = document.getElementById(INITIAL_DATA_ID)
  if (!el?.textContent) return null
  try {
    return JSON.parse(el.textContent) as InitialData
  } catch {
    return null
  }
}

/** Embeds `data` for readInitialDataFromPage. `<` is escaped so no string can close the script. */
export function initialDataScript(data: InitialData): string {
  const json = JSON.stringify(data).replace(/</g, '\\u003c')
  return `<script type="application/json" id="${INITIAL_DATA_ID}">${json}</script>`
}

/** The time event status is judged by: the build time until the page has hydrated. */
export function now(): number {
  return clockFrozen && initial ? initial.renderedAt : Date.now()
}

/** Called once the page has hydrated; event status then follows the real clock. */
export function thawClock(): void {
  clockFrozen = false
}
