import { describe, it, expect } from 'vitest'
import { getUpcomingEvents, sortNewestFirst } from '../index'
import type { Event } from '../types'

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

describe('getUpcomingEvents', () => {
  const full = (slug: string, date: string): Event => ({
    id: 1, slug, title: slug, date, time: '21:00 JST', venue: '', world: '', description: '', tags: [],
  })

  it('puts the earliest event first, even when bot events come after the built-in ones', () => {
    const builtIn = full('built-in', '2099-12-20')
    const fromBot = full('from-bot', '2099-12-05')
    expect(getUpcomingEvents([builtIn, fromBot]).map(e => e.slug)).toEqual(['from-bot', 'built-in'])
  })

  it('leaves out past events and respects the limit', () => {
    const list = [full('past', '2000-01-01'), full('c', '2099-03-01'), full('b', '2099-02-01'), full('a', '2099-01-01')]
    expect(getUpcomingEvents(list, 2).map(e => e.slug)).toEqual(['a', 'b'])
  })
})
