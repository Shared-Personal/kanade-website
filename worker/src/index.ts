import type { Env } from './types'
import { handlePostEvent }  from './handlers/postEvent'
import { handleGetEvents }  from './handlers/getEvents'
import { handleGetEvent }   from './handlers/getEvent'
import { handlePatchEvent } from './handlers/patchEvent'
import { handlePatchByDiscord, handleDeleteByDiscord } from './handlers/botEventByDiscord'
import { handlePostMedia, handleGetMedia, MEDIA_KEY_RE } from './media'
import { handleOptions, jsonResponse, notFound } from './cors'
import { requireApiKey } from './auth'
import { isValidDiscordRef } from './discordRef'

/** decodeURIComponent throws on malformed escapes like "%E0%A4%A". */
function safeDecode(value: string): string | null {
  try {
    return decodeURIComponent(value)
  } catch {
    return null
  }
}

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const method = request.method
  const path = url.pathname

  if (method === 'OPTIONS') return handleOptions(env)

  // Lets the Admin UI verify a key before unlocking, without exposing any data.
  if (path === '/api/auth-check') {
    if (method !== 'GET') return jsonResponse({ error: 'Method not allowed' }, env, 405)
    return (await requireApiKey(request, env)) ?? jsonResponse({ ok: true }, env)
  }

  if (path === '/api/media') {
    if (method === 'POST') return handlePostMedia(request, env)
    return jsonResponse({ error: 'Method not allowed' }, env, 405)
  }

  if (path.startsWith('/media/')) {
    if (method !== 'GET') return jsonResponse({ error: 'Method not allowed' }, env, 405)
    const key = safeDecode(path.slice('/media/'.length))
    if (key === null || !MEDIA_KEY_RE.test(key)) return notFound()
    return handleGetMedia(key, env)
  }

  if (path === '/api/events') {
    if (method === 'GET')  return handleGetEvents(request, env)
    if (method === 'POST') return handlePostEvent(request, env)
    return jsonResponse({ error: 'Method not allowed' }, env, 405)
  }

  const byDiscordMatch = path.match(/^\/api\/events\/by-discord\/([^/]+)$/)
  if (byDiscordMatch) {
    const ref = byDiscordMatch[1]
    if (!isValidDiscordRef(ref)) return jsonResponse({ error: 'Invalid Discord event ref' }, env, 400)
    if (method === 'PATCH')  return handlePatchByDiscord(ref, request, env)
    if (method === 'DELETE') return handleDeleteByDiscord(ref, request, env)
    return jsonResponse({ error: 'Method not allowed' }, env, 405)
  }

  const slugMatch = path.match(/^\/api\/events\/([^/]+)$/)
  if (slugMatch) {
    const slug = safeDecode(slugMatch[1])
    if (slug === null) return jsonResponse({ error: 'Invalid slug' }, env, 400)
    if (method === 'GET')   return handleGetEvent(slug, env)
    if (method === 'PATCH') return handlePatchEvent(slug, request, env)
    return jsonResponse({ error: 'Method not allowed' }, env, 405)
  }

  return jsonResponse({ error: 'Not found' }, env, 404)
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await route(request, env)
    } catch (err) {
      // Log server-side only; never send internal error details to the client.
      console.error('[worker] unhandled error:', err instanceof Error ? err.stack ?? err.message : err)
      return jsonResponse({ error: 'Internal server error' }, env, 500)
    }
  },
}
