import type { Env, D1Event, BotEventPatch } from '../types'
import { requireApiKey } from '../auth'
import { mapD1EventToResponse } from '../mapEvent'
import { jsonResponse } from '../cors'
import { parseIsoToJst } from '../parseIso'
import { splitLocation } from '../location'
import { imageUrlsOf, releaseMedia } from '../mediaLifecycle'
import { checkBotFields, checkTitleNotBlank } from '../validateBotPayload'
import { isPlainObject } from '../validateFields'

type PatchPlan = { clauses: string[]; values: unknown[] } | { error: string }

/**
 * Turns the bot's PATCH body into SQL SET clauses. Only bot-owned fields are
 * accepted; the slug and admin enrichment fields are never touched.
 */
export function buildBotPatch(raw: unknown): PatchPlan {
  if (!isPlainObject(raw)) return { error: 'Body must be a JSON object' }
  const fieldError = checkTitleNotBlank(raw.title) ?? checkBotFields(raw)
  if (fieldError) return { error: fieldError }
  // checkBotFields guarantees every present field is a string.
  const body = raw as BotEventPatch

  const clauses: string[] = []
  const values: unknown[] = []
  const set = (col: string, val: unknown) => { clauses.push(`${col} = ?`); values.push(val) }

  if (body.title !== undefined) set('title', body.title)
  if (body.event_start !== undefined) {
    const start = parseIsoToJst(body.event_start)
    if (!start) return { error: 'event_start must be a valid ISO 8601 datetime' }
    set('date', start.date)
    set('time', start.time)
  }
  if (body.event_end !== undefined) {
    const end = parseIsoToJst(body.event_end)
    if (!end) return { error: 'event_end must be a valid ISO 8601 datetime' }
    set('end_time', end.time)
  }
  if (body.location !== undefined) {
    const { venue, world } = splitLocation(body.location)
    set('venue', venue)
    set('world', world)
  }
  if (body.description !== undefined) set('description', body.description)
  if (body.poster_image !== undefined) set('poster_image', body.poster_image || null)

  if (clauses.length === 0) return { error: 'No fields to update' }
  return { clauses, values }
}

export async function handlePatchByDiscord(ref: string, request: Request, env: Env): Promise<Response> {
  const authError = await requireApiKey(request, env)
  if (authError) return authError

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON' }, env, 400)
  }

  const plan = buildBotPatch(body)
  if ('error' in plan) return jsonResponse({ error: plan.error }, env, 400)

  // Read the poster being replaced before the UPDATE overwrites it.
  const replacesPoster = (body as BotEventPatch).poster_image !== undefined
  const before = replacesPoster
    ? await env.DB.prepare('SELECT poster_image FROM events WHERE discord_event_ref = ?')
        .bind(ref)
        .first<{ poster_image: string | null }>()
    : null

  await env.DB.prepare(`UPDATE events SET ${plan.clauses.join(', ')} WHERE discord_event_ref = ?`)
    .bind(...plan.values, ref)
    .run()

  const row = await env.DB.prepare('SELECT * FROM events WHERE discord_event_ref = ?')
    .bind(ref)
    .first<D1Event>()

  if (!row) return jsonResponse({ error: 'Event not found' }, env, 404)

  await releaseMedia([before?.poster_image], new URL(request.url).origin, env)

  return jsonResponse(mapD1EventToResponse(row), env)
}

export async function handleDeleteByDiscord(ref: string, request: Request, env: Env): Promise<Response> {
  const authError = await requireApiKey(request, env)
  if (authError) return authError

  const row = await env.DB.prepare(
    'SELECT id, poster_image, banner_image, screenshots FROM events WHERE discord_event_ref = ?',
  )
    .bind(ref)
    .first<Pick<D1Event, 'id' | 'poster_image' | 'banner_image' | 'screenshots'>>()

  if (!row) return jsonResponse({ error: 'Event not found' }, env, 404)

  await env.DB.prepare('DELETE FROM events WHERE id = ?').bind(row.id).run()
  await releaseMedia(imageUrlsOf(row), new URL(request.url).origin, env)

  return jsonResponse({ deleted: true }, env)
}
