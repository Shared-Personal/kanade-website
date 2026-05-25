/**
 * Generates a deterministic URL-safe slug from a title and date.
 * "KANADE LIVE 2026" + "2026-04-18" → "kanade-live-2026-2026-04-18"
 * The date suffix makes slugs unique even when titles repeat across years.
 */
export function slugify(title: string, date: string): string {
  const titlePart = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')  // keep letters, numbers, spaces, hyphens
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60)
  return `${titlePart}-${date}`
}
