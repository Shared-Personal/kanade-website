import { describe, it, expect } from 'vitest'
import { safeExternalUrl } from '../safeExternalUrl'

describe('safeExternalUrl', () => {
  it('passes through https and http URLs', () => {
    expect(safeExternalUrl('https://x.com/FF14_Kanade2020/status/1')).toBe('https://x.com/FF14_Kanade2020/status/1')
    expect(safeExternalUrl('http://example.com')).toBe('http://example.com')
  })

  it('rejects dangerous schemes', () => {
    expect(safeExternalUrl('javascript:alert(1)')).toBeUndefined()
    expect(safeExternalUrl('  JavaScript:alert(1)')).toBeUndefined()
    expect(safeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeUndefined()
  })

  it('rejects empty, relative and malformed values', () => {
    expect(safeExternalUrl(undefined)).toBeUndefined()
    expect(safeExternalUrl('')).toBeUndefined()
    expect(safeExternalUrl('#')).toBeUndefined()
    expect(safeExternalUrl('/events')).toBeUndefined()
    expect(safeExternalUrl('not a url')).toBeUndefined()
  })
})
