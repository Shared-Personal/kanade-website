import type { Env, D1Event } from '../types'
import { mapD1EventToResponse } from '../mapEvent'
import { jsonResponse } from '../cors'

export async function handleGetEvents(_request: Request, env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    'SELECT * FROM events ORDER BY date ASC, time ASC'
  ).all<D1Event>()

  return jsonResponse(results.map(mapD1EventToResponse), env)
}
