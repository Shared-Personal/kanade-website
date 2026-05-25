import type { Env } from './types'
import { handlePostEvent }  from './handlers/postEvent'
import { handleGetEvents }  from './handlers/getEvents'
import { handleGetEvent }   from './handlers/getEvent'
import { handlePatchEvent } from './handlers/patchEvent'
import { handleOptions, jsonResponse } from './cors'

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const method = request.method
    const path = url.pathname

    if (method === 'OPTIONS') return handleOptions(env)

    if (path === '/api/events') {
      if (method === 'GET')  return handleGetEvents(request, env)
      if (method === 'POST') return handlePostEvent(request, env)
      return jsonResponse({ error: 'Method not allowed' }, env, 405)
    }

    const slugMatch = path.match(/^\/api\/events\/([^/]+)$/)
    if (slugMatch) {
      const slug = slugMatch[1]
      if (method === 'GET')   return handleGetEvent(slug, env)
      if (method === 'PATCH') return handlePatchEvent(slug, request, env)
      return jsonResponse({ error: 'Method not allowed' }, env, 405)
    }

    return jsonResponse({ error: 'Not found' }, env, 404)
  },
}
