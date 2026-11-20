import { describe, it, expect } from 'vitest'
import { validateContactForm, buildMailBody, EMPTY_CONTACT_FORM, type ContactForm } from '../contactForm'

const valid: ContactForm = {
  ...EMPTY_CONTACT_FORM,
  characterName: 'Kanade Hoshino',
  world: 'Tonberry',
  subject: 'Fan Message',
  message: 'Hello!',
}

describe('validateContactForm', () => {
  it('accepts a complete form with no email when no reply is wanted', () => {
    expect(validateContactForm(valid)).toEqual({})
  })

  it('requires character name, world, subject and message', () => {
    expect(validateContactForm(EMPTY_CONTACT_FORM)).toEqual({
      characterName: 'required',
      world: 'required',
      subject: 'required',
      message: 'required',
    })
  })

  it('wants a first and last name like the game uses', () => {
    expect(validateContactForm({ ...valid, characterName: 'Kanade' }).characterName).toBe('invalid')
    expect(validateContactForm({ ...valid, characterName: "Y'shtola Rhul" }).characterName).toBeUndefined()
    expect(validateContactForm({ ...valid, characterName: '  Kanade   Hoshino ' }).characterName).toBeUndefined()
  })

  it('requires an email only when a reply is wanted', () => {
    expect(validateContactForm({ ...valid, wantsReply: true }).email).toBe('requiredForReply')
    expect(validateContactForm({ ...valid, wantsReply: true, email: 'a@b.jp' }).email).toBeUndefined()
  })

  it('rejects a malformed email even when it is optional', () => {
    expect(validateContactForm({ ...valid, email: 'not-an-email' }).email).toBe('invalid')
  })
})

describe('buildMailBody', () => {
  const labels = { character: 'Character', email: 'Email', reply: 'Reply wanted', yes: 'Yes', no: 'No' }

  it('lists character@world, email and reply preference above the message', () => {
    const body = buildMailBody({ ...valid, email: 'a@b.jp', wantsReply: true }, labels)
    expect(body).toBe('Character: Kanade Hoshino @ Tonberry\nEmail: a@b.jp\nReply wanted: Yes\n\nHello!')
  })

  it('leaves the email line out when none was given', () => {
    expect(buildMailBody(valid, labels)).toBe('Character: Kanade Hoshino @ Tonberry\nReply wanted: No\n\nHello!')
  })
})
