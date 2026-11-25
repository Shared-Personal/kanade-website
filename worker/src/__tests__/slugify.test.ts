import { describe, it, expect } from 'vitest'
import { slugify } from '../slugify'

/**
 * Must match SAFE_SLUG in src/seo/routes.ts (the site's prerenderer). The worker
 * cannot import site code, so the pattern is repeated here on purpose: if the two
 * drift apart, events silently lose their prerendered page.
 */
const SAFE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const HASHED = (prefix: string, date: string) => new RegExp(`^${prefix}-[0-9a-z]{6}-${date}$`)

describe('slugify', () => {
  it('keeps the current slug for plain ASCII titles', () => {
    expect(slugify('KANADE LIVE 2026', '2026-04-18')).toBe('kanade-live-2026-2026-04-18')
  })

  it('drops punctuation without adding a word break, as before', () => {
    expect(slugify("Rock'n'Roll Night!", '2026-12-01')).toBe('rocknroll-night-2026-12-01')
  })

  it('folds full-width characters to ASCII', () => {
    expect(slugify('ＫＡＮＡＤＥ ＬＩＶＥ', '2026-12-01')).toBe('kanade-live-2026-12-01')
  })

  it('strips accents without adding a hash', () => {
    expect(slugify('Café Night', '2026-12-01')).toBe('cafe-night-2026-12-01')
  })

  it('keeps the ASCII words and adds a hash when Japanese text was dropped', () => {
    expect(slugify('KANADE × ラビットロップ!', '2026-05-30')).toMatch(HASHED('kanade', '2026-05-30'))
  })

  it('uses "event" plus a hash for an all-Japanese title', () => {
    expect(slugify('奏 定期演奏会', '2026-12-01')).toMatch(HASHED('event', '2026-12-01'))
  })

  it('uses "event" plus a hash when nothing slug-able is left', () => {
    expect(slugify('!!!', '2026-12-01')).toMatch(HASHED('event', '2026-12-01'))
  })

  it('is deterministic, so a repeated bot post still collides and returns 409', () => {
    expect(slugify('奏 定期演奏会', '2026-12-01')).toBe(slugify('奏 定期演奏会', '2026-12-01'))
  })

  it('treats case and width variants of one title as the same event', () => {
    expect(slugify('KANADE 定期', '2026-12-01')).toBe(slugify('ｋａｎａｄｅ 定期', '2026-12-01'))
  })

  it('gives different Japanese titles on the same date different slugs', () => {
    expect(slugify('奏 定期演奏会', '2026-12-01')).not.toBe(slugify('奏 特別公演', '2026-12-01'))
    expect(slugify('KANADE 定期', '2026-12-01')).not.toBe(slugify('KANADE 特別', '2026-12-01'))
  })

  it('never leaves a double hyphen when the 60-character cut lands on a word break', () => {
    const title = `${'a'.repeat(59)} b`  // the cut keeps "aaa…a-" (60 chars)
    const slug = slugify(title, '2026-12-01')
    expect(slug).toBe(`${'a'.repeat(59)}-2026-12-01`)
  })

  it('always produces a slug the site can prerender', () => {
    const titles = [
      'KANADE LIVE 2026', 'KANADE × ラビットロップ!', '奏 定期演奏会', 'Café Night', '!!!',
      'ＫＡＮＡＤＥ２０２６', '  spaced   out  ', '-leading and trailing-', 'emoji 🎵 night',
      `${'a'.repeat(59)} b`, '한국어 이벤트', 'Ünïcödé — mixed ／ 全角',
    ]
    for (const title of titles) {
      expect(slugify(title, '2026-12-01'), title).toMatch(SAFE_SLUG)
    }
  })
})
