import type { Env, D1Event } from '../types'
import { mapD1EventToResponse } from '../mapEvent'
import { jsonResponse } from '../cors'

export async function handleGetEvent(slug: string, env: Env): Promise<Response> {
  const row = await env.DB.prepare('SELECT * FROM events WHERE slug = ?')
    .bind(slug)
    .first<D1Event>()

  if (!row) return jsonResponse({ error: 'Event not found' }, env, 404)

  return jsonResponse(mapD1EventToResponse(row), env)
}
