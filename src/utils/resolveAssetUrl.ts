import { BASE_URL, SITE_URL } from '../data/config'

const ABSOLUTE_URL = /^https?:\/\//

/**
 * Static events store site-relative paths ("media/events/x/poster.webp") while
 * bot/admin-created events may store absolute https URLs. Prefixing an absolute
 * URL with BASE_URL would produce a broken "/https://..." path.
 */
export function resolveAssetUrl(path: string): string {
  return ABSOLUTE_URL.test(path) ? path : `${BASE_URL}${path}`
}

/** Same, but absolute output for og:image / JSON-LD consumers. */
export function resolveAssetUrlAbsolute(path: string): string {
  return ABSOLUTE_URL.test(path) ? path : `${SITE_URL}/${path}`
}
