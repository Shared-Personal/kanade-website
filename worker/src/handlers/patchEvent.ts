import type { Env, D1Event, EnrichPayload } from '../types'
import { requireAdminKey } from '../auth'
import { mapD1EventToResponse } from '../mapEvent'
import { jsonResponse } from '../cors'
import { findInvalidUrlField } from '../validateUrl'
import { imageUrlsOf, releaseMedia } from '../mediaLifecycle'
import {
  LIMITS, checkBannerPosition, checkIdArray, checkScreenshots, checkString,
  checkStringArray, firstError, isPlainObject,
} from '../validateFields'

/** Returns an error message if any field has the wrong type or size, else null. */
export function validateEnrich(body: unknown): string | null {
  if (!isPlainObject(body)) return 'Body must be a JSON object'
  return firstError(
    checkString('fullDescription', body.fullDescription, LIMITS.fullDescription),
    checkString('description',     body.description,     LIMITS.description),
    checkString('venue',           body.venue,           LIMITS.venue),
    checkString('world',           body.world,           LIMITS.world),
    checkString('ticketLink',      body.ticketLink,      LIMITS.url),
    checkString('twitterLink',     body.twitterLink,     LIMITS.url),
    checkString('streamLink',      body.streamLink,      LIMITS.url),
    checkString('bannerImage',     body.bannerImage,     LIMITS.url),
    checkString('posterImage',     body.posterImage,     LIMITS.url),
    checkBannerPosition(body.bannerPosition),
    checkStringArray('tags', body.tags, LIMITS.tags, LIMITS.tag),
    checkIdArray('memberIds', body.memberIds, LIMITS.memberIds),
    checkScreenshots(body.screenshots),
  )
}

export async function handlePatchEvent(slug: string, request: Request, env: Env): Promise<Response> {
  const authError = await requireAdminKey(request, env)
  if (authError) return authError

  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON' }, env, 400)
  }

  const typeError = validateEnrich(raw)
  if (typeError) return jsonResponse({ error: typeError }, env, 400)
  const body = raw as EnrichPayload

  const invalidField = findInvalidUrlField([
    ['ticketLink',  body.ticketLink,  'link'],
    ['twitterLink', body.twitterLink, 'link'],
    ['streamLink',  body.streamLink,  'link'],
    ['bannerImage', body.bannerImage, 'image'],
    ['posterImage', body.posterImage, 'image'],
    ...(body.screenshots ?? []).map(
      (s, i): [string, string | undefined, 'image'] => [`screenshots[${i}].src`, s.src, 'image'],
    ),
  ])
  if (invalidField) {
    return jsonResponse({ error: `${invalidField} must be an https:// URL (images may also be a relative path)` }, env, 400)
  }

  const setClauses: string[] = []
  const values: unknown[] = []

  const text = (col: string, val: string | undefined) => {
    if (val !== undefined) { setClauses.push(`${col} = ?`); values.push(val) }
  }
  const json = (col: string, val: unknown) => {
    if (val !== undefined) { setClauses.push(`${col} = ?`); values.push(JSON.stringify(val)) }
  }

  text('full_description', body.fullDescription)
  text('ticket_link',      body.ticketLink)
  text('twitter_link',     body.twitterLink)
  text('stream_link',      body.streamLink)
  text('banner_image',     body.bannerImage)
  text('banner_position',  body.bannerPosition)
  text('poster_image',     body.posterImage)
  text('world',            body.world)
  text('venue',            body.venue)
  text('description',      body.description)
  json('member_ids',       body.memberIds)
  json('tags',             body.tags)
  json('screenshots',      body.screenshots)

  if (setClauses.length === 0) {
    return jsonResponse({ error: 'No fields to update' }, env, 400)
  }

  // Read the images being replaced before the UPDATE overwrites them.
  const touchesImages = body.posterImage !== undefined
    || body.bannerImage !== undefined
    || body.screenshots !== undefined
  const before = touchesImages
    ? await env.DB.prepare('SELECT poster_image, banner_image, screenshots FROM events WHERE slug = ?')
        .bind(slug)
        .first<Pick<D1Event, 'poster_image' | 'banner_image' | 'screenshots'>>()
    : null

  values.push(slug)
  await env.DB.prepare(`UPDATE events SET ${setClauses.join(', ')} WHERE slug = ?`)
    .bind(...values)
    .run()

  const row = await env.DB.prepare('SELECT * FROM events WHERE slug = ?')
    .bind(slug)
    .first<D1Event>()

  if (!row) return jsonResponse({ error: 'Event not found' }, env, 404)

  if (before) await releaseMedia(imageUrlsOf(before), new URL(request.url).origin, env)

  return jsonResponse(mapD1EventToResponse(row), env)
}
