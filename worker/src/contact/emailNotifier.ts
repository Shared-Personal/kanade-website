import type { ContactMessage, ContactNotifier } from './types'

/**
 * Emails contact form messages through Resend (https://resend.com).
 * The sending domain contact.ff14-kanade.jp is verified in Resend; its DNS
 * records live under contact., so they never touch Proton's records on the
 * root domain. RESEND_API_KEY should be a "Sending access" key limited to
 * that domain. The recipient is fixed here, so the worker cannot be used to
 * mail anyone else.
 */
export const RESEND_URL = 'https://api.resend.com/emails'
const FROM = 'KANADE Contact Form <noreply@contact.ff14-kanade.jp>'
const TO = 'contact@ff14-kanade.jp'

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, ch => HTML_ESCAPES[ch])
}

export function contactSubject(msg: ContactMessage): string {
  return `[KANADE] ${msg.subject} — ${msg.characterName} @ ${msg.world}`
}

export function contactText(msg: ContactMessage): string {
  const lines = [`Character: ${msg.characterName} @ ${msg.world}`]
  if (msg.email) lines.push(`Email: ${msg.email}`)
  lines.push(`Reply wanted: ${msg.wantsReply ? 'Yes' : 'No'}`)
  if (!msg.email) lines.push('No email given: contact them in game.')
  return `${lines.join('\n')}\n\n${msg.message}`
}

export function contactHtml(msg: ContactMessage): string {
  return `<pre style="white-space:pre-wrap;font-family:inherit">${escapeHtml(contactText(msg))}</pre>`
}

/** Request body for Resend's POST /emails. */
export function resendPayload(msg: ContactMessage) {
  return {
    from: FROM,
    to: [TO],
    subject: contactSubject(msg),
    text: contactText(msg),
    html: contactHtml(msg),
    ...(msg.email ? { reply_to: msg.email } : {}),
  }
}

export const sendContactEmail: ContactNotifier = async (msg, env) => {
  if (!env.RESEND_API_KEY) throw new Error('RESEND_API_KEY is not set')
  const res = await fetch(RESEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(resendPayload(msg)),
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`Resend HTTP ${res.status}`)
}
