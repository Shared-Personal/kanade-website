/**
 * What happens to an uploaded image when an event stops using it.
 *
 * Images live in R2 as `events/<uuid>.<ext>` and are served from `/media/`.
 * The same URL can be reused by several events (admin pastes a poster URL as
 * another event's banner, for example), so an image is only moved once *no*
 * event in the database points at it any more.
 *
 * Unused images are archived, never deleted: they are moved to
 * `archive/events/<uuid>.<ext>`. Archived keys do not match MEDIA_KEY_RE, so
 * they are no longer public. To restore one, copy it back to its original key:
 *
 *   npx wrangler r2 object get kanade-media/archive/events/<file> --file=<file> --remote
 *   npx wrangler r2 object put kanade-media/events/<file> --file=<file> --remote
 */
import type { D1Event, Env } from './types'
import { mediaKeyFromUrl } from './media'

export const ARCHIVE_PREFIX = 'archive/'

/**
 * True when any event uses the URL as its poster, banner or a screenshot.
 * Screenshots are stored as a JSON array, so the URL is matched in its
 * JSON-encoded form (with quotes) to avoid matching a longer URL by prefix.
 * Exported so the test fake can recognise this query.
 */
export const MEDIA_REFERENCE_SQL =
  'SELECT 1 AS used FROM events WHERE poster_image = ?1 OR banner_image = ?1 OR instr(screenshots, ?2) > 0 LIMIT 1'

type ImageColumns = Pick<D1Event, 'poster_image' | 'banner_image' | 'screenshots'>

/** Every image URL an event row points at. */
export function imageUrlsOf(row: ImageColumns): string[] {
  const urls = [row.poster_image, row.banner_image]
  try {
    const shots: unknown = JSON.parse(row.screenshots ?? '[]')
    if (Array.isArray(shots)) {
      for (const s of shots) if (typeof s?.src === 'string') urls.push(s.src)
    }
  } catch {
    // Malformed screenshot JSON: nothing usable to release.
  }
  return urls.filter((u): u is string => Boolean(u))
}

export function archiveKeyFor(key: string): string {
  return `${ARCHIVE_PREFIX}${key}`
}

async function isMediaReferenced(url: string, env: Env): Promise<boolean> {
  const hit = await env.DB.prepare(MEDIA_REFERENCE_SQL).bind(url, JSON.stringify(url)).first()
  return hit !== null
}

/** R2 has no rename, so a move is copy-then-delete. */
async function archiveMedia(key: string, env: Env): Promise<void> {
  const object = await env.MEDIA.get(key)
  if (!object) return
  await env.MEDIA.put(archiveKeyFor(key), await object.arrayBuffer(), { httpMetadata: object.httpMetadata })
  await env.MEDIA.delete(key)
}

/**
 * Call after an UPDATE or DELETE with the image URLs the event used before.
 * Each URL that points at this worker's /media/ and is no longer used by any
 * event is archived. URLs hosted elsewhere are ignored.
 */
export async function releaseMedia(
  urls: Array<string | null | undefined>,
  origin: string,
  env: Env,
): Promise<void> {
  for (const url of new Set(urls)) {
    const key = mediaKeyFromUrl(url, origin)
    if (!url || !key) continue
    if (await isMediaReferenced(url, env)) continue
    await archiveMedia(key, env)
  }
}
