import { describe, it, expect } from 'vitest'
import { isValidDiscordRef } from '../discordRef'

describe('isValidDiscordRef', () => {
  it('accepts snowflake strings, including ones beyond Number.MAX_SAFE_INTEGER', () => {
    expect(isValidDiscordRef('1234567890123456789')).toBe(true)
    expect(isValidDiscordRef('1')).toBe(true)
  })

  it('rejects numbers, empty strings, non-digits and over-long values', () => {
    expect(isValidDiscordRef(1234567890123456789)).toBe(false)
    expect(isValidDiscordRef('')).toBe(false)
    expect(isValidDiscordRef('12a4')).toBe(false)
    expect(isValidDiscordRef('-5')).toBe(false)
    expect(isValidDiscordRef('1'.repeat(21))).toBe(false)
    expect(isValidDiscordRef(undefined)).toBe(false)
  })
})
