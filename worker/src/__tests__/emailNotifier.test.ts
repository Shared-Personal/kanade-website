import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  sendContactEmail, resendPayload, contactSubject, contactText, contactHtml, RESEND_URL,
} from '../contact/emailNotifier'
import type { ContactMessage } from '../contact/types'
import type { Env } from '../types'

const msg: ContactMessage = {
  characterName: 'Kanade Hoshino',
  world: 'Chocobo',
  email: 'a@b.jp',
  wantsReply: true,
  subject: 'Fan Message',
  message: 'Hello!',
}

const env = { RESEND_API_KEY: 're_test' } as unknown as Env

afterEach(() => vi.unstubAllGlobals())

describe('contact email content', () => {
  it('puts topic, character and world in the subject', () => {
    expect(contactSubject(msg)).toBe('[KANADE] Fan Message — Kanade Hoshino @ Chocobo')
  })

  it('lists who sent it and how to reply above the message', () => {
    expect(contactText(msg)).toBe(
      'Character: Kanade Hoshino @ Chocobo\nEmail: a@b.jp\nReply wanted: Yes\n\nHello!',
    )
  })

  it('says to use in-game contact when no email was given', () => {
    expect(contactText({ ...msg, email: null, wantsReply: false })).toBe(
      'Character: Kanade Hoshino @ Chocobo\nReply wanted: No\nNo email given: contact them in game.\n\nHello!',
    )
  })

  it('escapes HTML in the html part', () => {
    const html = contactHtml({ ...msg, message: '<script>alert(1)</script> & "x"' })
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;x&quot;')
  })
})

describe('resendPayload', () => {
  it('sends from the noreply address to the team, replying to the sender', () => {
    expect(resendPayload(msg)).toEqual({
      from: 'KANADE Contact Form <noreply@contact.ff14-kanade.jp>',
      to: ['contact@ff14-kanade.jp'],
      subject: '[KANADE] Fan Message — Kanade Hoshino @ Chocobo',
      text: contactText(msg),
      html: contactHtml(msg),
      reply_to: 'a@b.jp',
    })
  })

  it('leaves reply_to out for anonymous senders', () => {
    expect(resendPayload({ ...msg, email: null, wantsReply: false })).not.toHaveProperty('reply_to')
  })
})

describe('sendContactEmail', () => {
  it('POSTs to Resend with the API key', async () => {
    const fetchMock = vi.fn(async () => Response.json({ id: 'e1' }))
    vi.stubGlobal('fetch', fetchMock)
    await sendContactEmail(msg, env)
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(RESEND_URL)
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer re_test')
    expect(JSON.parse(init.body as string)).toEqual(resendPayload(msg))
  })

  it('throws when Resend rejects the request', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"message":"bad"}', { status: 422 })))
    await expect(sendContactEmail(msg, env)).rejects.toThrow('Resend HTTP 422')
  })
})
