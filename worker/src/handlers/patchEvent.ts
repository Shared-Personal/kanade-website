import type { Env, D1Event, EnrichPayload } from '../types'
import { requireAdminPassword } from '../auth'
import { mapD1EventToResponse } from '../mapEvent'
import { jsonResponse } from '../cors'

export async function handlePatchEvent(slug: string, request: Request, env: Env): Promise<Response> {
  const authError = requireAdminPassword(request, env)
  if (authError) return authError

  let body: EnrichPayload
  try {
    body = await request.json() as EnrichPayload
  } catch {
    return jsonResponse({ error: 'Invalid JSON' }, env, 400)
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

  values.push(slug)
  await env.DB.prepare(`UPDATE events SET ${setClauses.join(', ')} WHERE slug = ?`)
    .bind(...values)
    .run()

  const row = await env.DB.prepare('SELECT * FROM events WHERE slug = ?')
    .bind(slug)
    .first<D1Event>()

  if (!row) return jsonResponse({ error: 'Event not found' }, env, 404)

  return jsonResponse(mapD1EventToResponse(row), env)
}
