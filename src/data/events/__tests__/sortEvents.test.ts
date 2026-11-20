import { describe, it, expect } from 'vitest'
import { sortNewestFirst } from '../index'

const event = (slug: string, date: string, time = '21:00 JST') => ({ slug, date, time })

describe('sortNewestFirst', () => {
  it('puts the most recent event first and the oldest last', () => {
    const sorted = sortNewestFirst([
      event('a', '2025-03-01'),
      event('c', '2026-01-10'),
      event('b', '2025-08-20'),
    ])
    expect(sorted.map(e => e.slug)).toEqual(['c', 'b', 'a'])
  })

  it('orders events on the same day by start time, later first', () => {
    const sorted = sortNewestFirst([
      event('early', '2026-01-10', '19:00 JST'),
      event('late',  '2026-01-10', '22:30 JST'),
    ])
    expect(sorted.map(e => e.slug)).toEqual(['late', 'early'])
  })

  it('does not reorder the array it was given', () => {
    const input = [event('a', '2025-03-01'), event('b', '2026-01-10')]
    sortNewestFirst(input)
    expect(input.map(e => e.slug)).toEqual(['a', 'b'])
  })
})
