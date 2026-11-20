import type { Env } from './types'
import { jsonResponse } from './cors'

const encoder = new TextEncoder()

/**
 * Compares two secrets in constant time. Both sides are hashed first so the
 * comparison never short-circuits on length or on the first differing byte.
 */
async function secretsMatch(given: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(given)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ])
  const x = new Uint8Array(a)
  const y = new Uint8Array(b)
  let diff = 0
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i]
  return diff === 0
}

/**
 * Gate for every write route. Returns an error Response (429 when the caller's IP
 * is over the rate limit, 401 for a missing or wrong X-API-Key) or null on success.
 */
export async function requireApiKey(request: Request, env: Env): Promise<Response | null> {
  // Count every attempt, not only failures, so a locked-out IP cannot keep
  // testing guesses. The limiter binding is optional so local dev and tests run without it.
  if (env.AUTH_LIMITER) {
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    const { success } = await env.AUTH_LIMITER.limit({ key: ip })
    if (!success) return jsonResponse({ error: 'Too many requests' }, env, 429)
  }

  const key = request.headers.get('X-API-Key')
  // An unset secret must never let an empty or missing header through.
  if (!env.BOT_API_KEY || !key || !(await secretsMatch(key, env.BOT_API_KEY))) {
    return jsonResponse({ error: 'Unauthorized' }, env, 401)
  }
  return null
}

/**
 * Gate for the Admin UI's PATCH route. There is no separate admin password:
 * the admin signs in on /admin with the same BOT_API_KEY secret the Discord bot
 * uses (set with `npx wrangler secret put BOT_API_KEY`). Kept as its own name so
 * admin auth can move to something else later (e.g. Discord OAuth) without
 * touching the bot routes.
 */
export { requireApiKey as requireAdminKey }
