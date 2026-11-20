/**
 * Rules for the Contact page form. Kept free of React and translations so they
 * can be tested directly; the page maps each error code to a localized message.
 */

export interface ContactForm {
  /** In-game name, first and last, e.g. "Kanade Hoshino". */
  characterName: string
  /** Home world, e.g. "Tonberry". */
  world: string
  /** Optional, unless `wantsReply` is set. */
  email: string
  wantsReply: boolean
  subject: string
  message: string
}

export type ContactField = keyof Omit<ContactForm, 'wantsReply'>

export type ContactError = 'required' | 'invalid' | 'requiredForReply'

export type ContactErrors = Partial<Record<ContactField, ContactError>>

export const EMPTY_CONTACT_FORM: ContactForm = {
  characterName: '', world: '', email: '', wantsReply: false, subject: '', message: '',
}

/** In-game first + last name plus the space between them. */
export const CHARACTER_NAME_MAX = 21

/** Two Latin-letter words; apostrophes and hyphens allowed (e.g. "Y'shtola Rhul"). */
const CHARACTER_NAME_RE = /^[A-Za-z][A-Za-z'-]* [A-Za-z][A-Za-z'-]*$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Collapses runs of spaces so "  Kanade   Hoshino " reads as "Kanade Hoshino". */
export function normalizeCharacterName(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}

export function validateContactForm(form: ContactForm): ContactErrors {
  const errors: ContactErrors = {}
  const name = normalizeCharacterName(form.characterName)
  const email = form.email.trim()

  if (!name) errors.characterName = 'required'
  else if (!CHARACTER_NAME_RE.test(name)) errors.characterName = 'invalid'

  if (!form.world.trim()) errors.world = 'required'

  if (!email) {
    if (form.wantsReply) errors.email = 'requiredForReply'
  } else if (!EMAIL_RE.test(email)) {
    errors.email = 'invalid'
  }

  if (!form.subject.trim()) errors.subject = 'required'
  if (!form.message.trim()) errors.message = 'required'
  return errors
}

export interface MailBodyLabels {
  character: string
  email: string
  reply: string
  yes: string
  no: string
}

/** The text placed in the email: who sent it, how to reply, then the message. */
export function buildMailBody(form: ContactForm, labels: MailBodyLabels): string {
  const email = form.email.trim()
  const lines = [
    `${labels.character}: ${normalizeCharacterName(form.characterName)} @ ${form.world.trim()}`,
    ...(email ? [`${labels.email}: ${email}`] : []),
    `${labels.reply}: ${form.wantsReply ? labels.yes : labels.no}`,
  ]
  return `${lines.join('\n')}\n\n${form.message.trim()}`
}
