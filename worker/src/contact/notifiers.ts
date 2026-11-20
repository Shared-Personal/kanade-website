import type { Env } from '../types'
import type { ContactNotifier } from './types'
import { sendContactDiscord } from './discordNotifier'
import { sendContactEmail } from './emailNotifier'

/**
 * Every place a contact message is delivered. Each one is on only when its
 * secret is set, so a channel can be added or removed without a code change:
 *   CONTACT_DISCORD_WEBHOOK → private Discord channel
 *   RESEND_API_KEY          → email to contact@ff14-kanade.jp
 */
export function getContactNotifiers(env: Env): ContactNotifier[] {
  const notifiers: ContactNotifier[] = []
  if (env.CONTACT_DISCORD_WEBHOOK) notifiers.push(sendContactDiscord)
  if (env.RESEND_API_KEY) notifiers.push(sendContactEmail)
  return notifiers
}
