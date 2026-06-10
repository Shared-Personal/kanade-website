/**
 * URL fields stored through the API are rendered as <a href> / <img src> for every
 * site visitor, so they must never carry javascript:, data:, or other schemes.
 */

/** Links (ticket, stream, twitter): absolute https only. */
export function isSafeLink(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

/** Images may also be site-relative paths like "media/events/x/poster.webp". */
export function isSafeImage(value: string): boolean {
  if (isSafeLink(value)) return true
  // Relative path: no scheme, no protocol-relative "//", no path traversal, no
  // backslashes (browsers normalize "\\host\x" toward a protocol-relative URL).
  return !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)
    && !value.startsWith('//')
    && !value.includes('..')
    && !value.includes('\\')
}

export type UrlFieldKind = 'link' | 'image'

/**
 * Returns the name of the first invalid field, or null if all pass.
 * Undefined values are skipped (PATCH semantics); empty strings are allowed
 * so the Admin UI can clear a field.
 */
export function findInvalidUrlField(
  fields: Array<[name: string, value: string | undefined, kind: UrlFieldKind]>,
): string | null {
  for (const [name, value, kind] of fields) {
    if (value === undefined || value === '') continue
    const ok = kind === 'link' ? isSafeLink(value) : isSafeImage(value)
    if (!ok) return name
  }
  return null
}
