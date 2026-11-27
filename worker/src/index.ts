import type { Env } from './types'
import { handlePostEvent }  from './handlers/postEvent'
import { handleGetEvents }  from './handlers/getEvents'
import { handleGetEvent }   from './handlers/getEvent'
import { handlePatchEvent } from './handlers/patchEvent'
import { handlePostContact } from './handlers/postContact'
import { handlePatchByDiscord, handleDeleteByDiscord } from './handlers/botEventByDiscord'
import { handlePostMedia, handleGetMedia, MEDIA_KEY_RE } from './media'
import { handleOptions, jsonResponse, notFound } from './cors'
import { requireAdminKey } from './auth'
import { isValidDiscordRef } from './discordRef'
import { safeDecode } from './safeDecode'
import { isEventWrite, triggerSiteRebuild } from './rebuild'

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const method = request.method
  const path = url.pathname

  if (method === 'OPTIONS') return handleOptions(env)

  // Lets the Admin UI verify its key before unlocking, without exposing any data.
  if (path === '/api/auth-check') {
    if (method !== 'GET') return jsonResponse({ error: 'Method not allowed' }, env, 405)
    return (await requireAdminKey(request, env)) ?? jsonResponse({ ok: true }, env)
  }

  // Public: anyone may send a message. Guarded by rate limit, honeypot and Turnstile.
  if (path === '/api/contact') {
    if (method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, env, 405)
    return handlePostContact(request, env)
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
    if (method === 'GET')  return handleGetEvents(env)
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
  async fetch(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
    // HEAD is GET without the body (link checkers and uptime monitors use it).
    // Routes without a GET still answer 405, since GET isn't allowed there either.
    if (request.method === 'HEAD') {
      const res = await this.fetch(new Request(request, { method: 'GET' }), env, ctx)
      return new Response(null, res)
    }
    let response: Response
    try {
      response = await route(request, env)
    } catch (err) {
      // Log server-side only; never send internal error details to the client.
      console.error('[worker] unhandled error:', err instanceof Error ? err.stack ?? err.message : err)
      return jsonResponse({ error: 'Internal server error' }, env, 500)
    }
    // Rebuild the site in the background so the change gets a prerendered page.
    // waitUntil keeps the worker alive for it without delaying the bot's response.
    if (response.ok && isEventWrite(request.method, new URL(request.url).pathname)) {
      ctx?.waitUntil(triggerSiteRebuild(env))
    }
    return response
  },
}
