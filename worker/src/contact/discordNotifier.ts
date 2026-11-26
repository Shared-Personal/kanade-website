import type { ContactMessage, ContactNotifier } from './types'

/**
 * Posts contact form messages to a private Discord channel through a channel
 * webhook (Channel settings → Integrations → Webhooks → New Webhook → Copy URL),
 * stored as the CONTACT_DISCORD_WEBHOOK secret. Anyone with the URL can post
 * to that channel, so keep it out of the repo and logs.
 */

/** KANADE lavender. */
const EMBED_COLOR = 0xb8a1d9

/**
 * Discord renders markdown in embeds, so a visitor could write
 * "[Verify your account](https://evil.example)" and staff would see a clickable,
 * disguised link. Code formatting shows text exactly as typed and never makes
 * links. A backtick would close the code span early, so each one becomes the
 * look-alike "ˋ" (U+02CB).
 */
const neutralizeBackticks = (text: string) => text.replace(/`/g, 'ˋ')
export const codeBlock = (text: string) => `\`\`\`\n${neutralizeBackticks(text)}\n\`\`\``
export const inlineCode = (text: string) => `\`${neutralizeBackticks(text)}\``

export function discordPayload(msg: ContactMessage) {
  return {
    username: 'KANADE Contact Form',
    // Message text is user input: never let it ping @everyone, roles or users.
    allowed_mentions: { parse: [] as string[] },
    embeds: [{
      // From a fixed list (CONTACT_SUBJECTS); character name and world only allow
      // letters, ' and -. Message and email are free text, so they are code-formatted.
      title: msg.subject,
      description: codeBlock(msg.message),
      color: EMBED_COLOR,
      fields: [
        { name: 'Character', value: `${msg.characterName} @ ${msg.world}`, inline: true },
        { name: 'Email', value: msg.email ? inlineCode(msg.email) : 'Not given: contact them in game', inline: true },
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
