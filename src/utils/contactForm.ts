/**
 * Rules for the Contact page form. They match worker/src/contact/validateContact.ts,
 * so a form that passes here is never rejected by the worker without a field marked.
 * Kept free of React and translations so they can be tested directly; the page
 * maps each error code to a localized message.
 */

export interface ContactForm {
  /** In-game name, first and last, e.g. "Kanade Hoshino". */
  characterName: string
  /** Home world, e.g. "Chocobo". */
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
/** World names in English letters, as the worker requires (e.g. "Chocobo", not "チョコボ"). */
const WORLD_RE = /^[A-Za-z]{1,20}$/

/** Collapses runs of spaces so "  Kanade   Hoshino " reads as "Kanade Hoshino". */
export function normalizeCharacterName(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}

export function validateContactForm(form: ContactForm): ContactErrors {
  const errors: ContactErrors = {}
  const name = normalizeCharacterName(form.characterName)
  const email = form.email.trim()

  if (!name) errors.characterName = 'required'
  else if (name.length > CHARACTER_NAME_MAX || !CHARACTER_NAME_RE.test(name)) errors.characterName = 'invalid'

  const world = form.world.trim()
  if (!world) errors.world = 'required'
  else if (!WORLD_RE.test(world)) errors.world = 'invalid'

  if (!email) {
    if (form.wantsReply) errors.email = 'requiredForReply'
  } else if (!EMAIL_RE.test(email)) {
    errors.email = 'invalid'
  }

  if (!form.subject.trim()) errors.subject = 'required'
  if (!form.message.trim()) errors.message = 'required'
  return errors
}

/** The JSON body for POST /api/contact. Field names match the worker's validator. */
export interface ContactPayload {
  characterName: string
  world: string
  email: string
  wantsReply: boolean
  subject: string
  message: string
  /** Hidden honeypot. Always empty for people. */
  website: string
  turnstileToken: string
}

export function buildContactPayload(
  form: ContactForm,
  extra: { turnstileToken: string; website: string },
): ContactPayload {
  return {
    characterName: normalizeCharacterName(form.characterName),
    world: form.world.trim(),
    email: form.email.trim(),
    wantsReply: form.wantsReply,
    subject: form.subject,
    message: form.message.trim(),
    website: extra.website,
    turnstileToken: extra.turnstileToken,
  }
}
