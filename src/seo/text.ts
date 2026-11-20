const ABSOLUTE_URL = /^https?:\/\//

/** Site-relative path ("media/x.webp", "/events") → absolute URL; absolute URLs pass through. */
export function absoluteUrl(siteUrl: string, path: string): string {
  if (ABSOLUTE_URL.test(path)) return path
  return `${siteUrl}/${path.replace(/^\/+/, '')}`
}

/** Collapses whitespace and cuts to `max` characters (code points), ending with "…". */
export function truncate(text: string, max = 160): string {
  const chars = Array.from(text.replace(/\s+/g, ' ').trim())
  return chars.length <= max ? chars.join('') : `${chars.slice(0, max - 1).join('')}…`
}

/** "2026-10-03" → "2026年10月3日" */
export function formatDateJa(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return `${y}年${m}月${d}日`
}
