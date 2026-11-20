import type { Env } from '../types'

/** A validated contact form message, ready to hand to notifiers. */
export interface ContactMessage {
  /** "First Last", single space. */
  characterName: string
  world: string
  /** null when the sender stayed anonymous. */
  email: string | null
  wantsReply: boolean
  /** One of CONTACT_SUBJECTS. */
  subject: string
  message: string
}

/** Delivers a message somewhere (email today, Discord later). Throws on failure. */
export type ContactNotifier = (msg: ContactMessage, env: Env) => Promise<void>
