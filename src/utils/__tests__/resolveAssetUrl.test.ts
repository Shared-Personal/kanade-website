import { describe, it, expect } from 'vitest'
import { resolveAssetUrl, resolveAssetUrlAbsolute } from '../resolveAssetUrl'
import { BASE_URL, SITE_URL } from '../../data/config'

describe('resolveAssetUrl', () => {
  it('prefixes site-relative paths with BASE_URL', () => {
    expect(resolveAssetUrl('media/events/x/poster.webp')).toBe(`${BASE_URL}media/events/x/poster.webp`)
  })

  it('passes absolute URLs through unchanged (admin-entered banner URLs)', () => {
    expect(resolveAssetUrl('https://cdn.example.com/banner.webp')).toBe('https://cdn.example.com/banner.webp')
  })
})

describe('resolveAssetUrlAbsolute', () => {
  it('builds an absolute URL from a relative path for og:image / JSON-LD', () => {
    expect(resolveAssetUrlAbsolute('media/x.webp')).toBe(`${SITE_URL}/media/x.webp`)
  })

  it('passes absolute URLs through unchanged', () => {
    expect(resolveAssetUrlAbsolute('https://cdn.example.com/banner.webp')).toBe('https://cdn.example.com/banner.webp')
  })
})
