import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { isEventPast, isEventOngoing } from '../index'

// A helper that produces a minimal event object accepted by both functions.
// All times are in JST (UTC+9); the helpers convert internally.
function makeEvent(date: string, time: string, endTime?: string) {
  return { date, time, endTime }
}

// 2026-06-15 21:00 JST → 2026-06-15T12:00:00Z
const EVENT_START_UTC = Date.UTC(2026, 5, 15, 12, 0, 0)
// 2026-06-15 23:00 JST → 2026-06-15T14:00:00Z
const EVENT_END_UTC   = Date.UTC(2026, 5, 15, 14, 0, 0)

const EVENT_WITH_END    = makeEvent('2026-06-15', '21:00 JST', '23:00 JST')
const EVENT_WITHOUT_END = makeEvent('2026-06-15', '21:00 JST')

describe('isEventPast', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('returns false when event has not started', () => {
    vi.setSystemTime(EVENT_START_UTC - 60_000) // 1 min before start
    expect(isEventPast(EVENT_WITH_END)).toBe(false)
  })

  it('returns false while event is ongoing (before end)', () => {
    vi.setSystemTime(EVENT_START_UTC + 30 * 60_000) // 30 min after start
    expect(isEventPast(EVENT_WITH_END)).toBe(false)
  })

  it('returns true after end time when endTime is set', () => {
    vi.setSystemTime(EVENT_END_UTC + 1)
    expect(isEventPast(EVENT_WITH_END)).toBe(true)
  })

  it('returns false before start when no endTime', () => {
    vi.setSystemTime(EVENT_START_UTC - 1)
    expect(isEventPast(EVENT_WITHOUT_END)).toBe(false)
  })

  it('returns true at/after start time when no endTime', () => {
    vi.setSystemTime(EVENT_START_UTC)
    expect(isEventPast(EVENT_WITHOUT_END)).toBe(true)
  })
})

describe('isEventOngoing', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('returns false before event starts', () => {
    vi.setSystemTime(EVENT_START_UTC - 1)
    expect(isEventOngoing(EVENT_WITH_END)).toBe(false)
  })

  it('returns true at start time', () => {
    vi.setSystemTime(EVENT_START_UTC)
    expect(isEventOngoing(EVENT_WITH_END)).toBe(true)
  })

  it('returns true mid-event', () => {
    vi.setSystemTime(EVENT_START_UTC + 60 * 60_000) // 1 hour in
    expect(isEventOngoing(EVENT_WITH_END)).toBe(true)
  })

  it('returns false at/after end time', () => {
    vi.setSystemTime(EVENT_END_UTC)
    expect(isEventOngoing(EVENT_WITH_END)).toBe(false)
  })

  it('returns false when no endTime (ongoing status undefined without an end)', () => {
    vi.setSystemTime(EVENT_START_UTC + 30 * 60_000)
    expect(isEventOngoing(EVENT_WITHOUT_END)).toBe(false)
  })
})
