/**
 * Deterministic, URL-safe slug from a title and date. The output always matches
 * the site's prerender pattern /^[a-z0-9]+(?:-[a-z0-9]+)*$/ (SAFE_SLUG in
 * src/seo/routes.ts), so every event gets its own prerendered page.
 *
 *   "KANADE LIVE 2026" + "2026-04-18"        → "kanade-live-2026-2026-04-18"
 *   "KANADE × ラビットロップ!" + "2026-05-30" → "kanade-<hash>-2026-05-30"
 *   "奏 定期演奏会" + "2026-12-01"             → "event-<hash>-2026-12-01"
 *
 * Letters that cannot be written in ASCII (Japanese, Korean, …) are dropped, and a
 * short hash of the title is added so different titles on the same date stay
 * distinct. The hash is deterministic on purpose: the same title and date always
 * give the same base slug. A create without a Discord ref relies on that to get a
 * 409 for a repeat post; a create with one is deduplicated by the ref instead, and
 * a different event on the same base slug gets a numbered one (see postEvent.ts).
 * The bot's archive folders (repo_archive.py in the Calendar Bot) mirror this logic.
 */
export function slugify(title: string, date: string): string {
  const cleaned = title
    .normalize('NFKC')                 // full-width "ＫＡＮＡＤＥ" → "KANADE"
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')            // "Café" → "Cafe"
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '') // drop punctuation and symbols, as before

  const lostLetters = /[^a-z0-9\s-]/.test(cleaned)
  const words = cleaned
    .replace(/[^a-z0-9\s-]+/g, ' ')    // non-ASCII letters act as word breaks
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '')           // the cut (or the title) may leave edge hyphens

  const parts = [words || 'event']
  if (lostLetters || !words) parts.push(shortHash(cleaned.trim()))
  return `${parts.join('-')}-${date}`
}

/** 6-character base-36 FNV-1a hash. Stable across runs and platforms. */
function shortHash(text: string): string {
  let hash = 0x811c9dc5
  for (const char of text) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(36).padStart(7, '0').slice(-6)
}
