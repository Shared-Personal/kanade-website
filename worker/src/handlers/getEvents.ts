import type { Env, D1Event } from '../types'
import { mapD1EventToResponse } from '../mapEvent'
import { jsonResponse } from '../cors'

/**
 * Returns every event, oldest first, with no paging. That is deliberate: the
 * community has tens of events and the site filters and sorts them in the
 * browser. If the table ever grows into the thousands, add `?limit=&offset=`
 * here and page through them in src/data/remoteEvents.ts.
 */
export async function handleGetEvents(env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    'SELECT * FROM events ORDER BY date ASC, time ASC'
  ).all<D1Event>()

  return jsonResponse(results.map(mapD1EventToResponse), env)
}
