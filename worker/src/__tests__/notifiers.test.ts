import { describe, it, expect } from 'vitest'
import { getContactNotifiers } from '../contact/notifiers'
import { sendContactDiscord } from '../contact/discordNotifier'
import { sendContactEmail } from '../contact/emailNotifier'
import type { Env } from '../types'

const env = (fields: Partial<Env>) => fields as Env
const WEBHOOK = 'https://discord.com/api/webhooks/1/x'

describe('getContactNotifiers', () => {
  it('turns each notifier on only when its secret is set', () => {
    expect(getContactNotifiers(env({}))).toEqual([])
    expect(getContactNotifiers(env({ CONTACT_DISCORD_WEBHOOK: WEBHOOK }))).toEqual([sendContactDiscord])
    expect(getContactNotifiers(env({ RESEND_API_KEY: 're_x' }))).toEqual([sendContactEmail])
    expect(getContactNotifiers(env({ CONTACT_DISCORD_WEBHOOK: WEBHOOK, RESEND_API_KEY: 're_x' })))
      .toEqual([sendContactDiscord, sendContactEmail])
  })
})
