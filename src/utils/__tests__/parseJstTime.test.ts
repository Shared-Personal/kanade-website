import { describe, it, expect } from 'vitest'
import { parseJstHoursMinutes } from '../parseJstTime'

describe('parseJstHoursMinutes', () => {
  it('parses 24-hour time with JST suffix', () => {
    expect(parseJstHoursMinutes('21:00 JST')).toEqual({ hours: 21, minutes: 0 })
  })

  it('parses time with range and Japanese text', () => {
    expect(parseJstHoursMinutes('21:00〜23:15 JST (開場 20:45)')).toEqual({ hours: 21, minutes: 0 })
  })

  it('parses AM time and converts 12 AM to 0', () => {
    expect(parseJstHoursMinutes('12:00 AM JST')).toEqual({ hours: 0, minutes: 0 })
  })

  it('parses AM time leaving other hours unchanged', () => {
    expect(parseJstHoursMinutes('7:00 AM JST')).toEqual({ hours: 7, minutes: 0 })
  })

  it('parses PM time and adds 12 for hours < 12', () => {
    expect(parseJstHoursMinutes('8:30 PM JST')).toEqual({ hours: 20, minutes: 30 })
  })

  it('parses 12 PM (noon) without adding 12', () => {
    expect(parseJstHoursMinutes('12:00 PM JST')).toEqual({ hours: 12, minutes: 0 })
  })

  it('parses single-digit hour without leading zero', () => {
    expect(parseJstHoursMinutes('9:00 JST')).toEqual({ hours: 9, minutes: 0 })
  })

  it('returns fallback { hours: 23, minutes: 59 } for unparseable string', () => {
    expect(parseJstHoursMinutes('TBD')).toEqual({ hours: 23, minutes: 59 })
  })

  it('returns fallback for empty string', () => {
    expect(parseJstHoursMinutes('')).toEqual({ hours: 23, minutes: 59 })
  })
})
