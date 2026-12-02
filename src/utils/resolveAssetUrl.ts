import { BASE_URL } from '../data/config'

const ABSOLUTE_URL = /^https?:\/\//

/**
 * Static events store site-relative paths ("media/events/x/poster.webp") while
 * bot/admin-created events may store absolute https URLs. Prefixing an absolute
 * URL with BASE_URL would produce a broken "/https://..." path, and a leading
 * slash on a path would give "//media/...", which browsers read as another host.
 */
export function resolveAssetUrl(path: string): string {
  return ABSOLUTE_URL.test(path) ? path : `${BASE_URL}${path.replace(/^\/+/, '')}`
}
