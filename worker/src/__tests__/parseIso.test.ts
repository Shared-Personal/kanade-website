import { describe, it, expect } from 'vitest'
import { parseIsoToJst } from '../parseIso'
import { slugify } from '../slugify'

describe('parseIsoToJst', () => {
  it('keeps JST input as-is', () => {
    expect(parseIsoToJst('2026-07-04T12:00:00+09:00')).toEqual({ date: '2026-07-04', time: '12:00 JST' })
  })

  it('converts UTC to JST, rolling the date forward across midnight', () => {
    expect(parseIsoToJst('2026-07-04T16:30:00Z')).toEqual({ date: '2026-07-05', time: '01:30 JST' })
  })

  it('produces NaN markers for invalid input so postEvent can reject it', () => {
    const { date, time } = parseIsoToJst('not-a-date')
    expect(date.includes('NaN')).toBe(true)
    expect(time.includes('NaN')).toBe(true)
  })
})

describe('slugify', () => {
  it('builds a deterministic slug with date suffix', () => {
    expect(slugify('KANADE LIVE 2026', '2026-04-18')).toBe('kanade-live-2026-2026-04-18')
  })

  it('strips punctuation but keeps unicode letters', () => {
    expect(slugify('KANADE × ラビットロップ!', '2026-05-30')).toBe('kanade-ラビットロップ-2026-05-30')
  })
})
