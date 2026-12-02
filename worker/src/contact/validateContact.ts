import type { ContactMessage } from './types'

/**
 * Server-side rules for the Contact form. They mirror src/utils/contactForm.ts
 * on the site (the worker cannot import from src/) and add length caps.
 * None of the accepted values can contain CR or LF, except the message body,
 * so nothing a sender types can add email headers.
 */

/** Must match the <option> values on the Contact page. */
export const CONTACT_SUBJECTS: readonly string[] = [
  'Event Inquiry', 'Collaboration', 'Fan Message', 'General Question', 'Other',
]

const CHARACTER_NAME_MAX = 21
const EMAIL_MAX = 254
const MESSAGE_MAX = 2000
const TOKEN_MAX = 2048

const CHARACTER_NAME_RE = /^[A-Za-z][A-Za-z'-]* [A-Za-z][A-Za-z'-]*$/
/** Letters only, in any script: "Chocobo" or "チョコボ". No spaces, digits or symbols. */
const WORLD_RE = /^\p{L}{1,20}$/u
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface ValidContact {
  message: ContactMessage
  turnstileToken: string
}

type Fields = Record<string, unknown>

function asFields(raw: unknown): Fields | null {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? raw as Fields : null
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/** The hidden "website" field is only ever filled in by bots. */
export function isHoneypotFilled(raw: unknown): boolean {
  return text(asFields(raw)?.website).trim() !== ''
}

function isValidEmail(email: string, wantsReply: boolean): boolean {
  if (!email) return !wantsReply
  return email.length <= EMAIL_MAX && EMAIL_RE.test(email)
}

/** Returns the normalized message and token, or null if any field breaks the rules. */
export function validateContact(raw: unknown): ValidContact | null {
  const fields = asFields(raw)
  if (!fields) return null

  const characterName = text(fields.characterName).trim().replace(/\s+/g, ' ')
  const world = text(fields.world).trim()
  const email = text(fields.email).trim()
  const wantsReply = fields.wantsReply === true
  const subject = text(fields.subject)
  const message = text(fields.message).trim()
  const turnstileToken = text(fields.turnstileToken)

  const ok =
    characterName.length <= CHARACTER_NAME_MAX && CHARACTER_NAME_RE.test(characterName) &&
    WORLD_RE.test(world) &&
    isValidEmail(email, wantsReply) &&
    CONTACT_SUBJECTS.includes(subject) &&
    message.length > 0 && message.length <= MESSAGE_MAX &&
    turnstileToken.length > 0 && turnstileToken.length <= TOKEN_MAX
  if (!ok) return null

  return {
    message: { characterName, world, email: email || null, wantsReply, subject, message },
    turnstileToken,
  }
}
