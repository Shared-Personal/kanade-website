import { describe, it, expect } from 'vitest'
import { isSafeLink, isSafeImage, findInvalidUrlField } from '../validateUrl'

describe('isSafeLink', () => {
  it('accepts https URLs', () => {
    expect(isSafeLink('https://x.com/FF14_Kanade2020/status/123')).toBe(true)
  })

  it('rejects http, javascript:, data:, and non-URLs', () => {
    expect(isSafeLink('http://example.com')).toBe(false)
    expect(isSafeLink('javascript:alert(1)')).toBe(false)
    expect(isSafeLink('data:text/html,<script>alert(1)</script>')).toBe(false)
    expect(isSafeLink('not a url')).toBe(false)
  })
})

describe('isSafeImage', () => {
  it('accepts https URLs and relative paths', () => {
    expect(isSafeImage('https://cdn.example.com/banner.webp')).toBe(true)
    expect(isSafeImage('media/events/x/poster.webp')).toBe(true)
  })

  it('rejects schemes, protocol-relative URLs, path traversal, and backslashes', () => {
    expect(isSafeImage('javascript:alert(1)')).toBe(false)
    expect(isSafeImage('//evil.example.com/x.png')).toBe(false)
    expect(isSafeImage('../../etc/passwd')).toBe(false)
    expect(isSafeImage('\\\\evil.example.com\\x.png')).toBe(false)
  })

  it('rejects whitespace and control characters that browsers strip', () => {
    expect(isSafeImage(' javascript:alert(1)')).toBe(false)
    expect(isSafeImage('/\t/evil.example.com/x.png')).toBe(false)
    expect(isSafeImage('media/a\nb.png')).toBe(false)
    expect(isSafeLink('https://x.com/a b')).toBe(false)
    expect(isSafeLink(' https://x.com/')).toBe(false)
  })

  it('rejects non-string values', () => {
    expect(isSafeImage(5 as unknown as string)).toBe(false)
    expect(isSafeLink({} as unknown as string)).toBe(false)
  })
})

describe('findInvalidUrlField', () => {
  it('skips undefined and empty values (PATCH semantics / field clearing)', () => {
    expect(findInvalidUrlField([
      ['ticketLink', undefined, 'link'],
      ['streamLink', '', 'link'],
    ])).toBeNull()
  })

  it('returns the name of the first invalid field', () => {
    expect(findInvalidUrlField([
      ['ticketLink', 'https://ok.example.com', 'link'],
      ['streamLink', 'javascript:alert(1)', 'link'],
    ])).toBe('streamLink')
  })
})
