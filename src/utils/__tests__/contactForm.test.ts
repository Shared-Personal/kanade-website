import { describe, it, expect } from 'vitest'
import { validateContactForm, buildContactPayload, EMPTY_CONTACT_FORM, type ContactForm } from '../contactForm'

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

  it('rejects a name longer than the game allows, as the worker does', () => {
    expect(validateContactForm({ ...valid, characterName: 'Kanadekanade Hoshinoho' }).characterName).toBe('invalid')
  })

  it('takes the world name in English or Japanese, as the worker does', () => {
    expect(validateContactForm({ ...valid, world: 'チョコボ' }).world).toBeUndefined()
    expect(validateContactForm({ ...valid, world: 'Mana Titan' }).world).toBe('invalid')
    expect(validateContactForm({ ...valid, world: 'Choco<b>' }).world).toBe('invalid')
    expect(validateContactForm({ ...valid, world: ' Chocobo ' }).world).toBeUndefined()
  })

  it('requires an email only when a reply is wanted', () => {
    expect(validateContactForm({ ...valid, wantsReply: true }).email).toBe('requiredForReply')
    expect(validateContactForm({ ...valid, wantsReply: true, email: 'a@b.jp' }).email).toBeUndefined()
  })

  it('rejects a malformed email even when it is optional', () => {
    expect(validateContactForm({ ...valid, email: 'not-an-email' }).email).toBe('invalid')
  })
})

describe('buildContactPayload', () => {
  it('trims fields, normalizes the name and adds the token and honeypot', () => {
    const form = { ...valid, characterName: ' Kanade  Hoshino ', world: ' Tonberry ', email: ' a@b.jp ', message: ' Hello! ' }
    expect(buildContactPayload(form, { turnstileToken: 'tok', website: '' })).toEqual({
      characterName: 'Kanade Hoshino',
      world: 'Tonberry',
      email: 'a@b.jp',
      wantsReply: false,
      subject: 'Fan Message',
      message: 'Hello!',
      website: '',
      turnstileToken: 'tok',
    })
  })
})
