import type { ContactMessage, ContactNotifier } from './types'

/**
 * Sends contact form messages by email through the CONTACT_EMAIL send_email
 * binding. The sender domain contact.ff14-kanade.jp is set up in Cloudflare
 * Email Routing; the recipient must be a verified destination address and is
 * also pinned by `destination_address` in wrangler.toml.
 */
const FROM = { email: 'noreply@contact.ff14-kanade.jp', name: 'KANADE Contact Form' }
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

export const sendContactEmail: ContactNotifier = async (msg, env) => {
  await env.CONTACT_EMAIL.send({
    from: FROM,
    to: TO,
    subject: contactSubject(msg),
    text: contactText(msg),
    html: contactHtml(msg),
    ...(msg.email ? { replyTo: msg.email } : {}),
  })
}
