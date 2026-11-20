import { describe, it, expect } from 'vitest'
import { absoluteUrl, truncate, formatDateJa } from '../text'

const SITE = 'https://example.test'

describe('absoluteUrl', () => {
  it('joins a relative path onto the site URL', () => {
    expect(absoluteUrl(SITE, 'media/x.webp')).toBe('https://example.test/media/x.webp')
  })
  it('handles leading slashes and the root path', () => {
    expect(absoluteUrl(SITE, '/events')).toBe('https://example.test/events')
    expect(absoluteUrl(SITE, '/')).toBe('https://example.test/')
  })
  it('passes absolute URLs through unchanged', () => {
    expect(absoluteUrl(SITE, 'https://cdn.example.com/a.webp')).toBe('https://cdn.example.com/a.webp')
  })
})

describe('truncate', () => {
  it('collapses whitespace and keeps short text', () => {
    expect(truncate('a\n\n b')).toBe('a b')
  })
  it('cuts long text to max characters with an ellipsis, counting emoji as one', () => {
    const out = truncate('🍁'.repeat(200), 10)
    expect(Array.from(out)).toHaveLength(10)
    expect(out.endsWith('…')).toBe(true)
  })
})

describe('formatDateJa', () => {
  it('formats YYYY-MM-DD in Japanese without zero padding', () => {
    expect(formatDateJa('2026-10-03')).toBe('2026年10月3日')
  })
})
