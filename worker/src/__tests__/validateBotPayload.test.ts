import { describe, it, expect } from 'vitest'
import { validateBotCreate } from '../validateBotPayload'
import type { BotEventPayload } from '../types'

const base: BotEventPayload = {
  title: 'KANADE Live',
  event_start: '2026-12-05T21:00:00+09:00',
  event_end: '2026-12-05T23:00:00+09:00',
}

describe('validateBotCreate', () => {
  it('accepts a minimal payload and a full payload', () => {
    expect(validateBotCreate(base)).toBeNull()
    expect(validateBotCreate({
      ...base,
      location: 'Goblet 1-1 — Mana — Titan',
      tweet_url: 'https://x.com/FF14_Kanade2020/status/1',
      description: 'Live show',
      poster_image: 'https://api.example.com/media/events/x.jpg',
      discord_event_ref: '1234567890123456789',
    })).toBeNull()
  })

  it('requires title, event_start and event_end', () => {
    expect(validateBotCreate({ ...base, title: '' })).toMatch(/required/)
    expect(validateBotCreate({ ...base, event_start: '' })).toMatch(/required/)
  })

  it('rejects unsafe links and images', () => {
    expect(validateBotCreate({ ...base, tweet_url: 'javascript:alert(1)' })).toMatch(/tweet_url/)
    expect(validateBotCreate({ ...base, poster_image: 'javascript:alert(1)' })).toMatch(/poster_image/)
    expect(validateBotCreate({ ...base, banner_image: 'javascript:alert(1)' })).toMatch(/banner_image/)
  })

  it('rejects numeric or malformed discord_event_ref', () => {
    expect(validateBotCreate({ ...base, discord_event_ref: 123 as unknown as string })).toMatch(/discord_event_ref/)
    expect(validateBotCreate({ ...base, discord_event_ref: 'abc' })).toMatch(/discord_event_ref/)
  })

  it('rejects a non-string description', () => {
    expect(validateBotCreate({ ...base, description: 5 as unknown as string })).toMatch(/description/)
  })
})
