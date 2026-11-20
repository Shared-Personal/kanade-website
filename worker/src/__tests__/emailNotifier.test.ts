import { describe, it, expect, vi } from 'vitest'
import { sendContactEmail, contactSubject, contactText, contactHtml } from '../contact/emailNotifier'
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

describe('sendContactEmail', () => {
  function envWithSend() {
    const send = vi.fn(async () => ({ messageId: 'm1' }))
    return { env: { CONTACT_EMAIL: { send } } as unknown as Env, send }
  }

  it('sends from the noreply address to the team, replying to the sender', async () => {
    const { env, send } = envWithSend()
    await sendContactEmail(msg, env)
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      from: { email: 'noreply@contact.ff14-kanade.jp', name: 'KANADE Contact Form' },
      to: 'contact@ff14-kanade.jp',
      replyTo: 'a@b.jp',
      subject: '[KANADE] Fan Message — Kanade Hoshino @ Chocobo',
    }))
  })

  it('leaves replyTo out for anonymous senders', async () => {
    const { env, send } = envWithSend()
    await sendContactEmail({ ...msg, email: null, wantsReply: false }, env)
    expect(send.mock.calls[0][0]).not.toHaveProperty('replyTo')
  })

  it('lets send errors propagate', async () => {
    const env = { CONTACT_EMAIL: { send: vi.fn(async () => { throw new Error('E_DELIVERY_FAILED') }) } } as unknown as Env
    await expect(sendContactEmail(msg, env)).rejects.toThrow('E_DELIVERY_FAILED')
  })
})
