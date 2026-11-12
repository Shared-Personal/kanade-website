import { describe, it, expect } from 'vitest'
import { validateEnrich, handlePatchEvent } from '../handlers/patchEvent'
import { validateBotCreate } from '../validateBotPayload'
import { buildBotPatch } from '../handlers/botEventByDiscord'
import { LIMITS } from '../validateFields'
import { fakeDb, fakeEnv, authedRequest } from './fakes'

describe('validateEnrich', () => {
  it('accepts a full, well-typed payload', () => {
    expect(validateEnrich({
      fullDescription: 'Long text',
      description: 'Short',
      venue: 'Goblet 1-1',
      world: 'Mana — Titan',
      ticketLink: 'https://tickets.example.com',
      bannerImage: 'media/events/x/banner.webp',
      bannerPosition: '50% 40%',
      tags: ['Concert', 'Summer'],
      memberIds: [1, 2, 3],
      screenshots: [{ src: 'https://cdn.example.com/a.webp', caption: 'Stage' }],
    })).toBeNull()
    expect(validateEnrich({})).toBeNull()
  })

  it('rejects non-object bodies', () => {
    expect(validateEnrich(null)).toMatch(/object/)
    expect(validateEnrich([])).toMatch(/object/)
    expect(validateEnrich('x')).toMatch(/object/)
  })

  it('rejects wrong types', () => {
    expect(validateEnrich({ description: 5 })).toMatch(/description/)
    expect(validateEnrich({ ticketLink: {} })).toMatch(/ticketLink/)
    expect(validateEnrich({ tags: 'Concert' })).toMatch(/tags/)
    expect(validateEnrich({ tags: [1] })).toMatch(/tags/)
    expect(validateEnrich({ memberIds: ['1'] })).toMatch(/memberIds/)
    expect(validateEnrich({ memberIds: [-1] })).toMatch(/memberIds/)
    expect(validateEnrich({ screenshots: {} })).toMatch(/screenshots/)
    expect(validateEnrich({ screenshots: [{ src: 5 }] })).toMatch(/screenshots\[0\]\.src/)
    expect(validateEnrich({ screenshots: [{ src: 'a.png', caption: 5 }] })).toMatch(/caption/)
  })

  it('enforces size limits', () => {
    expect(validateEnrich({ description: 'x'.repeat(LIMITS.description + 1) })).toMatch(/at most/)
    expect(validateEnrich({ tags: Array(LIMITS.tags + 1).fill('t') })).toMatch(/at most/)
  })

  it('restricts bannerPosition to CSS position characters', () => {
    expect(validateEnrich({ bannerPosition: 'center top' })).toBeNull()
    expect(validateEnrich({ bannerPosition: '10px 2.5rem' })).toBeNull()
    expect(validateEnrich({ bannerPosition: 'url(https://evil)' })).toMatch(/bannerPosition/)
    expect(validateEnrich({ bannerPosition: '50%; color: red' })).toMatch(/bannerPosition/)
  })
})

describe('handlePatchEvent validation', () => {
  it('returns 400 (not 500) for a non-array screenshots field, without touching the DB', async () => {
    const db = fakeDb()
    const { env } = fakeEnv(db)
    const req = authedRequest('/api/events/x', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ screenshots: 'nope' }),
    })
    const res = await handlePatchEvent('x', req, env)
    expect(res.status).toBe(400)
    expect(db.calls).toHaveLength(0)
  })
})

describe('bot payload type checks', () => {
  const base = { title: 'Live', event_start: '2026-12-05T21:00:00+09:00', event_end: '2026-12-05T23:00:00+09:00' }

  it('rejects non-string and oversized create fields', () => {
    expect(validateBotCreate(null)).toMatch(/object/)
    expect(validateBotCreate({ ...base, title: 5 })).toMatch(/title/)
    expect(validateBotCreate({ ...base, title: '   ' })).toMatch(/title/)
    expect(validateBotCreate({ ...base, location: ['x'] })).toMatch(/location/)
    expect(validateBotCreate({ ...base, title: 'x'.repeat(LIMITS.title + 1) })).toMatch(/at most/)
  })

  it('rejects non-string and oversized patch fields', () => {
    expect(buildBotPatch(null as never)).toHaveProperty('error')
    expect(buildBotPatch({ event_start: 5 as never })).toHaveProperty('error')
    expect(buildBotPatch({ description: 'x'.repeat(LIMITS.description + 1) })).toHaveProperty('error')
  })
})
