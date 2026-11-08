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

export {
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
}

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
]

export function getEventBySlug(slug: string) {
  return events.find(e => e.slug === slug)
}

export function getEventById(id: number) {
  return events.find(e => e.id === id)
}

// Japan Standard Time is UTC+9 with no daylight saving time.
const JST_HOURS_AHEAD_OF_UTC = 9

function eventStartUtcMs(event: { date: string; time: string }): number {
  const { hours, minutes } = parseJstHoursMinutes(event.time)
  const [year, month, day] = event.date.split('-').map(Number)
  return Date.UTC(year, month - 1, day, hours - JST_HOURS_AHEAD_OF_UTC, minutes)
}

function eventEndUtcMs(event: { date: string; endTime?: string }): number | null {
  if (!event.endTime) return null
  const timeMatch = event.endTime.match(/(\d{1,2}):(\d{2})/)
  if (!timeMatch) return null
  const hours = parseInt(timeMatch[1], 10)
  const minutes = parseInt(timeMatch[2], 10)
  const [year, month, day] = event.date.split('-').map(Number)
  return Date.UTC(year, month - 1, day, hours - JST_HOURS_AHEAD_OF_UTC, minutes)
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

/** Returns upcoming (not past, not ongoing) events sorted by date ascending, optionally capped. */
export function getUpcomingEvents(limit?: number) {
  const upcoming = events
    .filter(e => !isEventPast(e) && !isEventOngoing(e))
    .sort((a, b) => eventStartUtcMs(a) - eventStartUtcMs(b))
  return typeof limit === 'number' ? upcoming.slice(0, limit) : upcoming
}
