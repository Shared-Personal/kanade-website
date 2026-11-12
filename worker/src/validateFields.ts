/**
 * Shared type and size checks for every write payload. Request bodies are
 * untyped JSON, so a TypeScript interface alone proves nothing at runtime.
 */

export const LIMITS = {
  title: 200,
  description: 4000,
  fullDescription: 20000,
  location: 300,
  venue: 200,
  world: 200,
  url: 2048,
  isoDatetime: 40,
  tag: 50,
  tags: 20,
  memberIds: 100,
  screenshots: 50,
  caption: 300,
  bannerPosition: 40,
} as const

/** CSS object-position values such as "50% 40%", "center top" or "10px 2.5rem". */
const BANNER_POSITION_RE = /^[a-z0-9%.\s-]*$/i

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Returns an error if `value` is present but not a string of at most `max` characters. */
export function checkString(name: string, value: unknown, max: number): string | null {
  if (value === undefined) return null
  if (typeof value !== 'string') return `${name} must be a string`
  if (value.length > max) return `${name} must be at most ${max} characters`
  return null
}

export function checkBannerPosition(value: unknown): string | null {
  const err = checkString('bannerPosition', value, LIMITS.bannerPosition)
  if (err) return err
  if (typeof value === 'string' && !BANNER_POSITION_RE.test(value)) {
    return 'bannerPosition may only contain letters, digits, spaces, "%", "." and "-"'
  }
  return null
}

export function checkStringArray(name: string, value: unknown, maxItems: number, maxLength: number): string | null {
  if (value === undefined) return null
  if (!Array.isArray(value)) return `${name} must be an array`
  if (value.length > maxItems) return `${name} may have at most ${maxItems} items`
  for (const item of value) {
    if (typeof item !== 'string' || item.length > maxLength) {
      return `${name} items must be strings of at most ${maxLength} characters`
    }
  }
  return null
}

export function checkIdArray(name: string, value: unknown, maxItems: number): string | null {
  if (value === undefined) return null
  if (!Array.isArray(value)) return `${name} must be an array`
  if (value.length > maxItems) return `${name} may have at most ${maxItems} items`
  if (!value.every(n => Number.isSafeInteger(n) && n >= 0)) return `${name} items must be non-negative integers`
  return null
}

export function checkScreenshots(value: unknown): string | null {
  if (value === undefined) return null
  if (!Array.isArray(value)) return 'screenshots must be an array'
  if (value.length > LIMITS.screenshots) return `screenshots may have at most ${LIMITS.screenshots} items`
  for (const [i, s] of value.entries()) {
    if (!isPlainObject(s)) return `screenshots[${i}] must be an object`
    if (typeof s.src !== 'string') return `screenshots[${i}].src must be a string`
    const err = checkString(`screenshots[${i}].src`, s.src, LIMITS.url)
      ?? checkString(`screenshots[${i}].caption`, s.caption, LIMITS.caption)
    if (err) return err
  }
  return null
}

/** Runs checks in order and returns the first error, or null. */
export function firstError(...results: Array<string | null>): string | null {
  return results.find(r => r !== null) ?? null
}
