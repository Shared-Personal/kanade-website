import type { Env } from '../types'
import { jsonResponse } from '../cors'
import { isHoneypotFilled, validateContact } from '../contact/validateContact'
import { verifyTurnstile } from '../contact/turnstile'
import { getContactNotifiers } from '../contact/notifiers'
import type { ContactMessage } from '../contact/types'

/** Far above any real form (2000-char message), far below anything abusive. */
const MAX_BODY_BYTES = 16 * 1024

/**
 * POST /api/contact. Order matters: cheap checks first, Turnstile only for
 * well-formed requests, and mail only for verified humans.
 * Rate limit → size → JSON → honeypot → fields → Turnstile → notify.
 */
export async function handlePostContact(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get('CF-Connecting-IP')

  if (env.CONTACT_LIMITER) {
    const { success } = await env.CONTACT_LIMITER.limit({ key: ip ?? 'unknown' })
    if (!success) return jsonResponse({ error: 'Too many messages' }, env, 429)
  }

  const raw = await readJson(request)
  if (raw === TOO_LARGE) return jsonResponse({ error: 'Message too large' }, env, 413)
  if (raw === INVALID) return jsonResponse({ error: 'Invalid JSON' }, env, 400)

  // Bots get a normal-looking success so they don't learn they were caught.
  if (isHoneypotFilled(raw)) return jsonResponse({ ok: true }, env)

  const valid = validateContact(raw)
  if (!valid) return jsonResponse({ error: 'Invalid form' }, env, 400)

  let human: boolean
  try {
    human = await verifyTurnstile(valid.turnstileToken, ip, env.TURNSTILE_SECRET_KEY)
  } catch (err) {
    console.error('[contact] Turnstile check failed:', err instanceof Error ? err.message : err)
    return jsonResponse({ error: 'Could not send' }, env, 502)
  }
  if (!human) return jsonResponse({ error: 'Verification failed' }, env, 403)

  if (!(await notifyAll(valid.message, env))) {
    return jsonResponse({ error: 'Could not send' }, env, 502)
  }
  return jsonResponse({ ok: true }, env)
}

const TOO_LARGE = Symbol('too large')
const INVALID = Symbol('invalid')

async function readJson(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get('Content-Length') ?? 0)
  if (declared > MAX_BODY_BYTES) return TOO_LARGE
  const body = await request.arrayBuffer()
  if (body.byteLength > MAX_BODY_BYTES) return TOO_LARGE
  try {
    return JSON.parse(new TextDecoder().decode(body))
  } catch {
    return INVALID
  }
}

/**
 * Sends to every configured channel at once. The message counts as delivered
 * if at least one channel took it, so a Discord outage alone doesn't make the
 * visitor retry and duplicate the email.
 */
async function notifyAll(msg: ContactMessage, env: Env): Promise<boolean> {
  const notifiers = getContactNotifiers(env)
  if (notifiers.length === 0) {
    console.error('[contact] no channel configured: set CONTACT_DISCORD_WEBHOOK and/or RESEND_API_KEY')
    return false
  }
  const results = await Promise.allSettled(notifiers.map(notify => notify(msg, env)))
  for (const result of results) {
    if (result.status === 'rejected') {
      const reason = result.reason
      console.error('[contact] delivery failed:', reason instanceof Error ? reason.message : reason)
    }
  }
  return results.some(result => result.status === 'fulfilled')
}
