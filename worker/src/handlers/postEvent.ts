import type { Env, BotEventPayload, D1Event } from '../types'
import { requireApiKey } from '../auth'
import { slugify } from '../slugify'
import { parseIsoToJst } from '../parseIso'
import { mapD1EventToResponse } from '../mapEvent'
import { jsonResponse } from '../cors'
import { splitLocation } from '../location'
import { validateBotCreate } from '../validateBotPayload'

export async function handlePostEvent(request: Request, env: Env): Promise<Response> {
  const authError = await requireApiKey(request, env)
  if (authError) return authError

  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON' }, env, 400)
  }

  const invalid = validateBotCreate(raw)
  if (invalid) return jsonResponse({ error: invalid }, env, 400)
  const body = raw as BotEventPayload

  const { date, time } = parseIsoToJst(body.event_start)
  const { time: endTime } = parseIsoToJst(body.event_end)
  if (date.includes('NaN') || time.includes('NaN') || endTime.includes('NaN')) {
    return jsonResponse({ error: 'event_start and event_end must be valid ISO 8601 datetimes' }, env, 400)
  }
  const slug = slugify(body.title, date)
  const { venue, world } = splitLocation(body.location)

  try {
    const result = await env.DB.prepare(`
      INSERT INTO events
        (slug, source, title, date, time, end_time, venue, world, description,
         twitter_link, poster_image, discord_event_ref)
      VALUES (?, 'bot', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      slug, body.title, date, time, endTime, venue, world,
      body.description ?? '',
      body.tweet_url ?? null,
      body.poster_image ?? null,
      body.discord_event_ref ?? null,
    ).run()

    const row = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
      .bind(result.meta.last_row_id)
      .first<D1Event>()

    if (!row) return jsonResponse({ error: 'Insert failed' }, env, 500)

    return jsonResponse(mapD1EventToResponse(row), env, 201)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    if (message.includes('UNIQUE constraint failed')) {
      return jsonResponse({ error: 'Event already exists', slug }, env, 409)
    }
    console.error('[postEvent] database error:', message)
    return jsonResponse({ error: 'Database error' }, env, 500)
  }
}
