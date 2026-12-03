import { describe, it, expect } from 'vitest'
import { members, memberSlug, memberPath, getMemberBySlug } from '../members'
import { memberEvents } from '../memberEvents'
import type { Event } from '../events/types'

const SAFE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

describe('memberSlug', () => {
  it('derives a lowercase, dash-separated slug from the name', () => {
    expect(memberSlug({ name: 'Shia Crawford' })).toBe('shia-crawford')
    expect(memberSlug({ name: 'Fu-Jin' })).toBe('fu-jin')
    expect(memberSlug({ name: 'The MaSin' })).toBe('the-masin')
    expect(memberPath({ name: 'Homucifer Re' })).toBe('/members/homucifer-re')
  })

  it('gives every real member a unique, URL-safe slug', () => {
    const slugs = members.map(memberSlug)
    for (const slug of slugs) expect(slug).toMatch(SAFE_SLUG)
    expect(new Set(slugs).size).toBe(slugs.length)
  })

  it('looks members up by slug', () => {
    expect(getMemberBySlug('shia-crawford')?.name).toBe('Shia Crawford')
    expect(getMemberBySlug('nobody')).toBeUndefined()
  })
})

describe('memberEvents', () => {
  const ev = (id: number, date: string, memberIds?: number[]): Event => ({
    id, slug: `e${id}`, title: `E${id}`, date, time: '21:00 JST', venue: 'v', world: 'w', description: 'd', tags: [], memberIds,
  })

  it('lists events naming the member, or named by the member, newest first', () => {
    const list = [ev(1, '2026-01-01', [7]), ev(2, '2026-03-01', [8]), ev(3, '2026-02-01'), ev(4, '2026-04-01', [7, 8])]
    expect(memberEvents({ id: 7, eventIds: [3] }, list).map(e => e.id)).toEqual([4, 3, 1])
    expect(memberEvents({ id: 9 }, list)).toEqual([])
  })
})
