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
 * Returns an error Response (429 when the caller's IP is over the rate limit,
 * 401 for a missing or wrong X-API-Key) or null when the key equals `expected`.
 */
async function requireKey(request: Request, env: Env, expected: string | undefined): Promise<Response | null> {
  // Count every attempt, not only failures, so a locked-out IP cannot keep
  // testing guesses. The limiter binding is optional so local dev and tests run without it.
  if (env.AUTH_LIMITER) {
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    const { success } = await env.AUTH_LIMITER.limit({ key: ip })
    if (!success) return jsonResponse({ error: 'Too many requests' }, env, 429)
  }

  const key = request.headers.get('X-API-Key')
  // An unset secret must never let an empty or missing header through.
  if (!expected || !key || !(await secretsMatch(key, expected))) {
    return jsonResponse({ error: 'Unauthorized' }, env, 401)
  }
  return null
}

/**
 * Gate for the Discord bot's routes (create, update and delete events, upload media).
 * Accepts only BOT_API_KEY (`npx wrangler secret put BOT_API_KEY`).
 */
export function requireApiKey(request: Request, env: Env): Promise<Response | null> {
  return requireKey(request, env, env.BOT_API_KEY)
}

/**
 * Gate for the Admin UI (/admin): its key check and its PATCH route. Accepts only
 * ADMIN_API_KEY (`npx wrangler secret put ADMIN_API_KEY`), never the bot's key, so
 * either secret can be rotated or revoked without touching the other, and a leak of
 * one does not hand out the other's powers. Unset means /admin cannot sign in.
 */
export function requireAdminKey(request: Request, env: Env): Promise<Response | null> {
  return requireKey(request, env, env.ADMIN_API_KEY)
}
