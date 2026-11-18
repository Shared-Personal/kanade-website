import type { Env, D1Event, BotEventPatch } from '../types'
import { requireApiKey } from '../auth'
import { mapD1EventToResponse } from '../mapEvent'
import { jsonResponse } from '../cors'
import { parseIsoToJst } from '../parseIso'
import { splitLocation } from '../location'
import { isSafeImage } from '../validateUrl'
import { mediaKeyFromUrl } from '../media'
import { LIMITS, checkString, firstError, isPlainObject } from '../validateFields'

type PatchPlan = { clauses: string[]; values: unknown[] } | { error: string }

/**
 * Turns the bot's PATCH body into SQL SET clauses. Only bot-owned fields are
 * accepted; the slug and admin enrichment fields are never touched.
 */
export function buildBotPatch(body: BotEventPatch): PatchPlan {
  if (!isPlainObject(body)) return { error: 'Body must be a JSON object' }
  const typeError = firstError(
    checkString('title', body.title, LIMITS.title),
    checkString('event_start', body.event_start, LIMITS.isoDatetime),
    checkString('event_end', body.event_end, LIMITS.isoDatetime),
    checkString('location', body.location, LIMITS.location),
    checkString('description', body.description, LIMITS.description),
    checkString('poster_image', body.poster_image, LIMITS.url),
  )
  if (typeError) return { error: typeError }

  const clauses: string[] = []
  const values: unknown[] = []
  const set = (col: string, val: unknown) => { clauses.push(`${col} = ?`); values.push(val) }

  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim()) return { error: 'title must be a non-empty string' }
    set('title', body.title)
  }
  if (body.event_start !== undefined) {
    const { date, time } = parseIsoToJst(String(body.event_start))
    if (date.includes('NaN') || time.includes('NaN')) return { error: 'event_start must be a valid ISO 8601 datetime' }
    set('date', date)
    set('time', time)
  }
  if (body.event_end !== undefined) {
    const { time } = parseIsoToJst(String(body.event_end))
    if (time.includes('NaN')) return { error: 'event_end must be a valid ISO 8601 datetime' }
    set('end_time', time)
  }
  if (body.location !== undefined) {
    if (typeof body.location !== 'string') return { error: 'location must be a string' }
    const { venue, world } = splitLocation(body.location)
    set('venue', venue)
    set('world', world)
  }
  if (body.description !== undefined) {
    if (typeof body.description !== 'string') return { error: 'description must be a string' }
    set('description', body.description)
  }
  if (body.poster_image !== undefined) {
    if (typeof body.poster_image !== 'string' || (body.poster_image && !isSafeImage(body.poster_image))) {
      return { error: 'poster_image must be an https:// URL or a relative path' }
    }
    set('poster_image', body.poster_image || null)
  }

  if (clauses.length === 0) return { error: 'No fields to update' }
  return { clauses, values }
}

export async function handlePatchByDiscord(ref: string, request: Request, env: Env): Promise<Response> {
  const authError = await requireApiKey(request, env)
  if (authError) return authError

  let body: BotEventPatch
  try {
    body = await request.json() as BotEventPatch
  } catch {
    return jsonResponse({ error: 'Invalid JSON' }, env, 400)
  }

  const plan = buildBotPatch(body)
  if ('error' in plan) return jsonResponse({ error: plan.error }, env, 400)

  // Read the poster being replaced before the UPDATE overwrites it.
  const before = body.poster_image === undefined
    ? null
    : await env.DB.prepare('SELECT poster_image FROM events WHERE discord_event_ref = ?')
        .bind(ref)
        .first<{ poster_image: string | null }>()

  await env.DB.prepare(`UPDATE events SET ${plan.clauses.join(', ')} WHERE discord_event_ref = ?`)
    .bind(...plan.values, ref)
    .run()

  const row = await env.DB.prepare('SELECT * FROM events WHERE discord_event_ref = ?')
    .bind(ref)
    .first<D1Event>()

  if (!row) return jsonResponse({ error: 'Event not found' }, env, 404)

  const oldPoster = before?.poster_image
  const oldKey = mediaKeyFromUrl(oldPoster, new URL(request.url).origin)
  if (oldKey && oldPoster && isUnreferenced(oldPoster, row)) await env.MEDIA.delete(oldKey)

  return jsonResponse(mapD1EventToResponse(row), env)
}

/** True if the event no longer uses `url` as its poster, banner or a screenshot. */
function isUnreferenced(url: string, row: D1Event): boolean {
  return row.poster_image !== url
    && row.banner_image !== url
    && !(row.screenshots ?? '').includes(JSON.stringify(url))
}

export async function handleDeleteByDiscord(ref: string, request: Request, env: Env): Promise<Response> {
  const authError = await requireApiKey(request, env)
  if (authError) return authError

  const row = await env.DB.prepare('SELECT id, poster_image FROM events WHERE discord_event_ref = ?')
    .bind(ref)
    .first<{ id: number; poster_image: string | null }>()

  if (!row) return jsonResponse({ error: 'Event not found' }, env, 404)

  await env.DB.prepare('DELETE FROM events WHERE id = ?').bind(row.id).run()

  const key = mediaKeyFromUrl(row.poster_image, new URL(request.url).origin)
  if (key) await env.MEDIA.delete(key)

  return jsonResponse({ deleted: true }, env)
}
