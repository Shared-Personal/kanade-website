import type { Env, BotEventPayload, D1Event } from '../types'
import { requireApiKey } from '../auth'
import { slugify } from '../slugify'
import { parseIsoToJst } from '../parseIso'
import { mapD1EventToResponse } from '../mapEvent'
import { jsonResponse } from '../cors'
import { isSafeLink } from '../validateUrl'

export async function handlePostEvent(request: Request, env: Env): Promise<Response> {
  const authError = requireApiKey(request, env)
  if (authError) return authError

  let body: BotEventPayload
  try {
    body = await request.json() as BotEventPayload
  } catch {
    return jsonResponse({ error: 'Invalid JSON' }, env, 400)
  }

  if (!body.title || !body.event_start || !body.event_end) {
    return jsonResponse({ error: 'title, event_start, and event_end are required' }, env, 400)
  }

  if (body.tweet_url && !isSafeLink(body.tweet_url)) {
    return jsonResponse({ error: 'tweet_url must be an https:// URL' }, env, 400)
  }

  const { date, time } = parseIsoToJst(body.event_start)
  const { time: endTime } = parseIsoToJst(body.event_end)
  if (date.includes('NaN') || time.includes('NaN') || endTime.includes('NaN')) {
    return jsonResponse({ error: 'event_start and event_end must be valid ISO 8601 datetimes' }, env, 400)
  }
  const slug = slugify(body.title, date)

  // Parse "Goblet 1-1 — Mana — Titan" → venue="Goblet 1-1", world="Mana — Titan"
  let venue = body.location ?? ''
  let world = ''
  if (body.location?.includes(' — ')) {
    const idx = body.location.indexOf(' — ')
    venue = body.location.slice(0, idx).trim()
    world = body.location.slice(idx + 3).trim()
  }

  try {
    const result = await env.DB.prepare(`
      INSERT INTO events
        (slug, source, title, date, time, end_time, venue, world, description, twitter_link, discord_event_id)
      VALUES (?, 'bot', ?, ?, ?, ?, ?, ?, '', ?, ?)
    `).bind(
      slug, body.title, date, time, endTime, venue, world,
      body.tweet_url ?? null,
      body.discord_event_id ?? null,
    ).run()

    const row = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
      .bind(result.meta.last_row_id)
      .first<D1Event>()

    if (!row) return jsonResponse({ error: 'Insert failed' }, env, 500)

    return jsonResponse(mapD1EventToResponse(row), env, 201)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    if (message.includes('UNIQUE constraint failed')) {
      return jsonResponse({ error: 'Event with this slug already exists', slug }, env, 409)
    }
    console.error('[postEvent] database error:', message)
    return jsonResponse({ error: 'Database error' }, env, 500)
  }
}
