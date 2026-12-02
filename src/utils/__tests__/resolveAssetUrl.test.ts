import { describe, it, expect } from 'vitest'
import { resolveAssetUrl } from '../resolveAssetUrl'
import { BASE_URL } from '../../data/config'

describe('resolveAssetUrl', () => {
  it('prefixes site-relative paths with BASE_URL', () => {
    expect(resolveAssetUrl('media/events/x/poster.webp')).toBe(`${BASE_URL}media/events/x/poster.webp`)
  })

  it('passes absolute URLs through unchanged (admin-entered banner URLs)', () => {
    expect(resolveAssetUrl('https://cdn.example.com/banner.webp')).toBe('https://cdn.example.com/banner.webp')
  })

  it('does not turn a path with a leading slash into a protocol-relative URL', () => {
    expect(resolveAssetUrl('/media/events/x.webp')).toBe(`${BASE_URL}media/events/x.webp`)
  })
})
