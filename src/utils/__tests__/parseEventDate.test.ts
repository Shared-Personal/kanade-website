import { describe, it, expect } from 'vitest'
import { parseEventDate } from '../parseEventDate'

describe('parseEventDate', () => {
  it('returns the written calendar date in every timezone (local-midnight construction)', () => {
    const d = parseEventDate('2026-05-30')
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(4)
    expect(d.getDate()).toBe(30)
  })
})
