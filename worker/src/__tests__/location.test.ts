import { describe, it, expect } from 'vitest'
import { splitLocation } from '../location'

describe('splitLocation', () => {
  it('splits venue from world on the first " — "', () => {
    expect(splitLocation('Goblet 1-1 — Mana — Titan')).toEqual({ venue: 'Goblet 1-1', world: 'Mana — Titan' })
  })

  it('keeps the whole string as venue when there is no separator', () => {
    expect(splitLocation('Crystal DC')).toEqual({ venue: 'Crystal DC', world: '' })
  })

  it('returns empty strings for missing input', () => {
    expect(splitLocation(undefined)).toEqual({ venue: '', world: '' })
    expect(splitLocation('')).toEqual({ venue: '', world: '' })
  })
})
