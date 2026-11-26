import { describe, it, expect, vi, afterEach } from 'vitest'
import { sendContactDiscord, discordPayload } from '../contact/discordNotifier'
import type { ContactMessage } from '../contact/types'
import type { Env } from '../types'

const WEBHOOK = 'https://discord.com/api/webhooks/123/abc'

const msg: ContactMessage = {
  characterName: 'Kanade Hoshino',
  world: 'Chocobo',
  email: 'a@b.jp',
  wantsReply: true,
  subject: 'Fan Message',
  message: 'Hello @everyone!',
}

const env = { CONTACT_DISCORD_WEBHOOK: WEBHOOK } as unknown as Env

afterEach(() => vi.unstubAllGlobals())

describe('discordPayload', () => {
  it('puts the topic in the title and the message in the description', () => {
    const embed = discordPayload(msg).embeds[0]
    expect(embed.title).toBe('Fan Message')
    expect(embed.description).toBe('```\nHello @everyone!\n```')
  })

  it('shows markdown links as plain text so staff cannot be phished', () => {
    const embed = discordPayload({ ...msg, message: '[Verify](https://evil.example) **now**' }).embeds[0]
    expect(embed.description).toBe('```\n[Verify](https://evil.example) **now**\n```')
  })

  it('cannot break out of the code block with backticks', () => {
    const embed = discordPayload({ ...msg, message: 'a ```\n[x](https://evil.example)\n``` b' }).embeds[0]
    expect(embed.description.slice(4, -4)).not.toContain('`')
    expect(embed.description.startsWith('```\n') && embed.description.endsWith('\n```')).toBe(true)
  })

  it('code-formats the email too, which may itself contain a markdown link', () => {
    const email = '[x](https://evil.example)@x.io`'
    expect(discordPayload({ ...msg, email }).embeds[0].fields[1].value).toBe('`[x](https://evil.example)@x.ioˋ`')
  })

  it('lists character, email and reply preference as fields', () => {
    expect(discordPayload(msg).embeds[0].fields).toEqual([
      { name: 'Character', value: 'Kanade Hoshino @ Chocobo', inline: true },
      { name: 'Email', value: '`a@b.jp`', inline: true },
      { name: 'Reply wanted', value: 'Yes', inline: true },
    ])
  })

  it('says to use in-game contact when no email was given', () => {
    const fields = discordPayload({ ...msg, email: null, wantsReply: false }).embeds[0].fields
    expect(fields[1]).toEqual({ name: 'Email', value: 'Not given: contact them in game', inline: true })
  })

  it('never lets message text ping anyone', () => {
    expect(discordPayload(msg).allowed_mentions).toEqual({ parse: [] })
  })
})

describe('sendContactDiscord', () => {
  it('POSTs the payload to the webhook', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)
    await sendContactDiscord(msg, env)
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(WEBHOOK)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual(discordPayload(msg))
  })

  it('throws when Discord rejects the request', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('rate limited', { status: 429 })))
    await expect(sendContactDiscord(msg, env)).rejects.toThrow('Discord webhook HTTP 429')
  })
})
