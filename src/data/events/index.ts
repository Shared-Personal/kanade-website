export type { Event, EventScreenshot } from './types'

import { parseJstHoursMinutes } from '../../utils/parseJstTime'
import { kanadeLive2026 } from './2026-04-18-kanade-live'
import { housingTour77 } from './2026-04-19-housing-tour-77'
import { kanadeRabbitPop2026 } from './2026-05-30-kanade-rabbit-pop'
import { umiNoSokoNeIro } from './2026-07-11-umi-no-soko-ne-iro'
import { rapiMatsuri2026 } from './2026-07-18-rapi-matsuri'
import { housingTour79 } from './2026-07-26-housing-tour-79'
import { kukuriYoseAmayoNoTsuki } from './2026-08-11-kukuri-yose-amayo-no-tsuki'
import { kanade7thAnniversaryDay1 } from './2026-08-15-kanade-7th-anniversary-day1'
import { kanade7thAnniversaryDay2 } from './2026-08-22-kanade-7th-anniversary-day2'
import { kanadeShurei } from './2026-10-03-kanade-shurei'
import { emsKanadeCollab } from './2026-10-17-ems-kanade-collab'
import { masinBirthday2026 } from './2026-11-14-masin-birthday'
import { eofestaTownHousingTour } from './2026-11-28-eofesta-town-housing-tour'
import { sayaKanadeJointPlay } from './2026-12-01-saya-kanade-joint-play'

export const events = [
  kanadeLive2026,
  housingTour77,
  kanadeRabbitPop2026,
  umiNoSokoNeIro,
  rapiMatsuri2026,
  housingTour79,
  kukuriYoseAmayoNoTsuki,
  kanade7thAnniversaryDay1,
  kanade7thAnniversaryDay2,
  kanadeShurei,
  emsKanadeCollab,
  masinBirthday2026,
  eofestaTownHousingTour,
  sayaKanadeJointPlay,
]

export function getEventBySlug(slug: string) {
  return events.find(e => e.slug === slug)
}

// Japan Standard Time is UTC+9 with no daylight saving time.
const JST_HOURS_AHEAD_OF_UTC = 9

const DAY_MS = 24 * 60 * 60 * 1000
const CLOCK_TIME = /\d{1,2}:\d{2}/

/** UTC milliseconds for a JST clock time on the given YYYY-MM-DD date. */
function jstToUtcMs(date: string, time: string): number {
  const { hours, minutes } = parseJstHoursMinutes(time)
  const [year, month, day] = date.split('-').map(Number)
  return Date.UTC(year, month - 1, day, hours - JST_HOURS_AHEAD_OF_UTC, minutes)
}

function eventStartUtcMs(event: { date: string; time: string }): number {
  return jstToUtcMs(event.date, event.time)
}

/**
 * Only the end *time* is stored, so an end at or before the start means the
 * event runs past midnight (e.g. 22:00 → 01:00) and ends on the next day.
 */
function eventEndUtcMs(event: { date: string; time: string; endTime?: string }): number | null {
  if (!event.endTime || !CLOCK_TIME.test(event.endTime)) return null
  const end = jstToUtcMs(event.date, event.endTime)
  return end > eventStartUtcMs(event) ? end : end + DAY_MS
}

/** Returns true if the event is currently in progress (between start and end time). */
export function isEventOngoing(event: { date: string; time: string; endTime?: string }): boolean {
  const now = Date.now()
  const start = eventStartUtcMs(event)
  const end = eventEndUtcMs(event)
  if (end === null) return false
  return now >= start && now < end
}

/** Returns true if the event's date+time (JST) is fully in the past (after end time if set, else after start time). */
export function isEventPast(event: { date: string; time: string; endTime?: string }): boolean {
  const now = Date.now()
  const end = eventEndUtcMs(event)
  if (end !== null) return now >= end
  return eventStartUtcMs(event) <= now
}

/** A copy of `events` ordered by start (JST), most recent first. Used for the Past list. */
export function sortNewestFirst<T extends { date: string; time: string }>(events: readonly T[]): T[] {
  return [...events].sort((a, b) => eventStartUtcMs(b) - eventStartUtcMs(a))
}

/** Returns upcoming (not past, not ongoing) events sorted by date ascending, optionally capped. */
export function getUpcomingEvents(limit?: number) {
  const upcoming = events
    .filter(e => !isEventPast(e) && !isEventOngoing(e))
    .sort((a, b) => eventStartUtcMs(a) - eventStartUtcMs(b))
  return typeof limit === 'number' ? upcoming.slice(0, limit) : upcoming
}
