import type { ContactMessage, ContactNotifier } from './types'

/**
 * Posts contact form messages to a private Discord channel through a channel
 * webhook (Channel settings → Integrations → Webhooks → New Webhook → Copy URL),
 * stored as the CONTACT_DISCORD_WEBHOOK secret. Anyone with the URL can post
 * to that channel, so keep it out of the repo and logs.
 */

/** KANADE lavender. */
const EMBED_COLOR = 0xb8a1d9

export function discordPayload(msg: ContactMessage) {
  return {
    username: 'KANADE Contact Form',
    // Message text is user input: never let it ping @everyone, roles or users.
    allowed_mentions: { parse: [] as string[] },
    embeds: [{
      title: msg.subject,
      description: msg.message,
      color: EMBED_COLOR,
      fields: [
        { name: 'Character', value: `${msg.characterName} @ ${msg.world}`, inline: true },
        { name: 'Email', value: msg.email ?? 'Not given: contact them in game', inline: true },
        { name: 'Reply wanted', value: msg.wantsReply ? 'Yes' : 'No', inline: true },
      ],
    }],
  }
}

export const sendContactDiscord: ContactNotifier = async (msg, env) => {
  if (!env.CONTACT_DISCORD_WEBHOOK) throw new Error('CONTACT_DISCORD_WEBHOOK is not set')
  const res = await fetch(env.CONTACT_DISCORD_WEBHOOK, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(discordPayload(msg)),
    signal: AbortSignal.timeout(10_000),
  })
  // Status only: the response body could echo the webhook URL.
  if (!res.ok) throw new Error(`Discord webhook HTTP ${res.status}`)
}
