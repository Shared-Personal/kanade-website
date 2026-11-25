import { describe, it, expect } from 'vitest'
import { parseIsoToJst } from '../parseIso'

describe('parseIsoToJst', () => {
  it('keeps JST input as-is', () => {
    expect(parseIsoToJst('2026-07-04T12:00:00+09:00')).toEqual({ date: '2026-07-04', time: '12:00 JST' })
  })

  it('converts UTC to JST, rolling the date forward across midnight', () => {
    expect(parseIsoToJst('2026-07-04T16:30:00Z')).toEqual({ date: '2026-07-05', time: '01:30 JST' })
  })

  it('returns null for input that is not a datetime', () => {
    expect(parseIsoToJst('not-a-date')).toBeNull()
    expect(parseIsoToJst('2026-13-45T99:00:00+09:00')).toBeNull()
  })
})
