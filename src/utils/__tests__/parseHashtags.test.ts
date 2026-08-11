import { describe, it, expect } from 'vitest'
import { parseHashtags, hashtagUrl } from '../parseHashtags'

describe('hashtagUrl', () => {
  it('builds the X hashtag search URL for a Japanese tag', () => {
    expect(hashtagUrl('ルガテッド')).toBe(
      'https://x.com/hashtag/%E3%83%AB%E3%82%AC%E3%83%86%E3%83%83%E3%83%89?src=hashtag_click',
    )
  })

  it('builds the URL for an ASCII tag', () => {
    expect(hashtagUrl('FF14_KANADE')).toBe('https://x.com/hashtag/FF14_KANADE?src=hashtag_click')
  })
})

describe('parseHashtags', () => {
  it('returns a single text segment when there is no hashtag', () => {
    expect(parseHashtags('no tags here')).toEqual([{ type: 'text', value: 'no tags here' }])
  })

  it('returns an empty array for an empty string', () => {
    expect(parseHashtags('')).toEqual([])
  })

  it('extracts a Japanese hashtag and stops at the following character', () => {
    const segments = parseHashtags('ゲスト: #ルガテッド（Roegadyn）様')
    expect(segments).toEqual([
      { type: 'text', value: 'ゲスト: ' },
      {
        type: 'hashtag',
        value: '#ルガテッド',
        tag: 'ルガテッド',
        href: 'https://x.com/hashtag/%E3%83%AB%E3%82%AC%E3%83%86%E3%83%83%E3%83%89?src=hashtag_click',
      },
      { type: 'text', value: '（Roegadyn）様' },
    ])
  })

  it('keeps underscores as part of the tag', () => {
    const segments = parseHashtags('#FF14_KANADE もついに7周年！')
    expect(segments[0]).toEqual({
      type: 'hashtag',
      value: '#FF14_KANADE',
      tag: 'FF14_KANADE',
      href: 'https://x.com/hashtag/FF14_KANADE?src=hashtag_click',
    })
    expect(segments[1]).toEqual({ type: 'text', value: ' もついに7周年！' })
  })

  it('handles multiple hashtags in one string', () => {
    const segments = parseHashtags('#one and #two')
    expect(segments.filter(s => s.type === 'hashtag').map(s => s.value)).toEqual(['#one', '#two'])
  })

  it('preserves newlines in surrounding text', () => {
    const segments = parseHashtags('line one\n#tag\nline two')
    expect(segments[0]).toEqual({ type: 'text', value: 'line one\n' })
    expect(segments[2]).toEqual({ type: 'text', value: '\nline two' })
  })

  it('does not treat a lone # as a hashtag', () => {
    expect(parseHashtags('a # b')).toEqual([{ type: 'text', value: 'a # b' }])
  })
})
