export const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

/** "ff14-kanade.jp, www.ff14-kanade.jp" → ["ff14-kanade.jp", "www.ff14-kanade.jp"]; empty → []. */
export function parseHostnames(value: string | undefined): string[] {
  return (value ?? '').split(',').map(h => h.trim().toLowerCase()).filter(Boolean)
}

/**
 * Asks Cloudflare whether a Turnstile token is genuine. Returns false for a bad
 * or reused token, or one issued on a hostname outside `allowedHostnames` (a
 * token solved on someone else's page that embeds our site key). An empty list
 * skips the hostname check. Throws when the check itself could not run (missing
 * secret, network or Cloudflare error) so the caller can answer 502 instead of
 * blaming the visitor.
 */
export async function verifyTurnstile(
  token: string,
  ip: string | null,
  secret: string,
  allowedHostnames: readonly string[] = [],
): Promise<boolean> {
  if (!secret) throw new Error('TURNSTILE_SECRET_KEY is not set')

  const body = new FormData()
  body.append('secret', secret)
  body.append('response', token)
  if (ip) body.append('remoteip', ip)
  body.append('idempotency_key', crypto.randomUUID())

  const res = await fetch(SITEVERIFY_URL, { method: 'POST', body, signal: AbortSignal.timeout(10_000) })
  if (!res.ok) throw new Error(`siteverify HTTP ${res.status}`)
  const data = await res.json() as { success?: unknown; hostname?: unknown }
  if (data.success !== true) return false
  if (allowedHostnames.length === 0) return true
  return typeof data.hostname === 'string' && allowedHostnames.includes(data.hostname.toLowerCase())
}
