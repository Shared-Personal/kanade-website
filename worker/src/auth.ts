import type { Env } from './types'

/** Returns a 401 Response if the X-API-Key header is missing or wrong. Returns null if auth passes. */
export function requireApiKey(request: Request, env: Env): Response | null {
  const key = request.headers.get('X-API-Key')
  if (!key || key !== env.BOT_API_KEY) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }
  return null
}

/** Admin PATCH uses the same key as the bot for now. Future: Discord OAuth token. */
export { requireApiKey as requireAdminPassword }
