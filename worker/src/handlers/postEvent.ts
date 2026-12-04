import type { Env, BotEventPayload, D1Event } from '../types'
import { requireApiKey } from '../auth'
import { slugify } from '../slugify'
import { parseIsoToJst } from '../parseIso'
import { mapD1EventToResponse } from '../mapEvent'
import { jsonResponse } from '../cors'
import { splitLocation } from '../location'
import { validateBotCreate } from '../validateBotPayload'

/** Inserts that lose a race for a slug pick again; after this many tries the caller retries later. */
const MAX_INSERT_ATTEMPTS = 3

/**
 * `base` if it is free, else the first free `base-2`, `base-3`, …
 * `taken` holds the slugs already in use that start with `base`.
 */
export function nextFreeSlug(base: string, taken: Iterable<string>): string {
  const used = new Set(taken)
  if (!used.has(base)) return base
  for (let n = 2; ; n++) {
    const candidate = `${base}-${n}`
    if (!used.has(candidate)) return candidate
  }
}

async function findFreeSlug(base: string, env: Env): Promise<string> {
  // Slugs only hold [a-z0-9-], so LIKE's wildcards (% and _) cannot appear in `base`.
  const { results } = await env.DB.prepare('SELECT slug FROM events WHERE slug = ? OR slug LIKE ?')
    .bind(base, `${base}-%`)
    .all<{ slug: string }>()
  return nextFreeSlug(base, results.map(r => r.slug))
}

async function slugForDiscordRef(ref: string, env: Env): Promise<string | null> {
  const row = await env.DB.prepare('SELECT slug FROM events WHERE discord_event_ref = ?')
    .bind(ref)
    .first<{ slug: string }>()
  return row?.slug ?? null
}

const alreadyExists = (slug: string, env: Env) =>
  jsonResponse({ error: 'Event already exists', slug }, env, 409)

/**
 * Creates a bot event.
 *
 * With a discord_event_ref, 409 means exactly "this Discord event is already on
 * the site" and carries that event's slug. A different event that happens to share
 * the title and date gets the next free slug (…-2026-12-05-2) instead.
 * Without a ref, a slug clash is still treated as a duplicate (409).
 */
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

  const start = parseIsoToJst(body.event_start)
  const end = parseIsoToJst(body.event_end)
  if (!start || !end) {
    return jsonResponse({ error: 'event_start and event_end must be valid ISO 8601 datetimes' }, env, 400)
  }
  const { date, time } = start
  const endTime = end.time
  const baseSlug = slugify(body.title, date)
  const { venue, world } = splitLocation(body.location)
  const ref = body.discord_event_ref ?? null

  if (ref) {
    const existing = await slugForDiscordRef(ref, env)
    if (existing) return alreadyExists(existing, env)
  }

  for (let attempt = 0; attempt < MAX_INSERT_ATTEMPTS; attempt++) {
    const slug = ref ? await findFreeSlug(baseSlug, env) : baseSlug
    try {
      const result = await env.DB.prepare(`
        INSERT INTO events
          (slug, source, title, date, time, end_time, venue, world, description,
           full_description, twitter_link, poster_image, banner_image, discord_event_ref)
        VALUES (?, 'bot', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        slug, body.title, date, time, endTime, venue, world,
        body.description ?? '',
        body.full_description || null,
        body.tweet_url ?? null,
        body.poster_image ?? null,
        body.banner_image || null,
        ref,
      ).run()

      const row = await env.DB.prepare('SELECT * FROM events WHERE id = ?')
        .bind(result.meta.last_row_id)
        .first<D1Event>()

      if (!row) return jsonResponse({ error: 'Insert failed' }, env, 500)

      return jsonResponse(mapD1EventToResponse(row), env, 201)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      if (!message.includes('UNIQUE constraint failed')) {
        console.error('[postEvent] database error:', message)
        return jsonResponse({ error: 'Database error' }, env, 500)
      }
      if (!ref) return alreadyExists(slug, env)
      if (message.includes('discord_event_ref')) {
        // The same Discord event was inserted concurrently (e.g. a bot retry).
        return alreadyExists((await slugForDiscordRef(ref, env)) ?? slug, env)
      }
      // Another event took this slug between the lookup and the insert: pick again.
    }
  }

  console.error('[postEvent] no free slug after retries:', baseSlug)
  return jsonResponse({ error: 'Could not reserve a slug, try again' }, env, 503)
}
