export const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

/**
 * Asks Cloudflare whether a Turnstile token is genuine. Returns false for a bad
 * or reused token; throws when the check itself could not run (missing secret,
 * network or Cloudflare error) so the caller can answer 502 instead of blaming
 * the visitor.
 */
export async function verifyTurnstile(token: string, ip: string | null, secret: string): Promise<boolean> {
  if (!secret) throw new Error('TURNSTILE_SECRET_KEY is not set')

  const body = new FormData()
  body.append('secret', secret)
  body.append('response', token)
  if (ip) body.append('remoteip', ip)
  body.append('idempotency_key', crypto.randomUUID())

  const res = await fetch(SITEVERIFY_URL, { method: 'POST', body })
  if (!res.ok) throw new Error(`siteverify HTTP ${res.status}`)
  const data = await res.json() as { success?: unknown }
  return data.success === true
}
