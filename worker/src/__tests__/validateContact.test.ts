import { describe, it, expect } from 'vitest'
import { validateContact, isHoneypotFilled } from '../contact/validateContact'

const valid = {
  characterName: 'Kanade Hoshino',
  world: 'Chocobo',
  email: '',
  wantsReply: false,
  subject: 'Fan Message',
  message: 'Hello!',
  website: '',
  turnstileToken: 'tok',
}

describe('validateContact', () => {
  it('returns the normalized message and token for a valid form', () => {
    expect(validateContact({ ...valid, characterName: '  Kanade   Hoshino ', message: ' Hi \n' })).toEqual({
      message: {
        characterName: 'Kanade Hoshino',
        world: 'Chocobo',
        email: null,
        wantsReply: false,
        subject: 'Fan Message',
        message: 'Hi',
      },
      turnstileToken: 'tok',
    })
  })

  it('rejects non-objects', () => {
    for (const raw of [null, 'x', 1, []]) expect(validateContact(raw)).toBeNull()
  })

  it('wants a first and last name of at most 21 characters', () => {
    expect(validateContact({ ...valid, characterName: 'Kanade' })).toBeNull()
    expect(validateContact({ ...valid, characterName: "Y'shtola Rhul" })).not.toBeNull()
    expect(validateContact({ ...valid, characterName: 'Abcdefghijk Lmnopqrstuv' })).toBeNull()
    expect(validateContact({ ...valid, characterName: 'Kanade\r\nBcc: x' })).toBeNull()
  })

  it('accepts a world name written in Japanese', () => {
    expect(validateContact({ ...valid, world: 'チョコボ' })?.message.world).toBe('チョコボ')
    expect(validateContact({ ...valid, world: 'マンドラゴラ' })).not.toBeNull()
  })

  it('wants a world made of letters only', () => {
    expect(validateContact({ ...valid, world: 'チョコ ボ' })).toBeNull()
    expect(validateContact({ ...valid, world: '[link](https://x.y)' })).toBeNull()
    expect(validateContact({ ...valid, world: '' })).toBeNull()
    expect(validateContact({ ...valid, world: 'Choco bo' })).toBeNull()
    expect(validateContact({ ...valid, world: 'A'.repeat(21) })).toBeNull()
  })

  it('requires an email only when a reply is wanted', () => {
    expect(validateContact({ ...valid, wantsReply: true })).toBeNull()
    expect(validateContact({ ...valid, wantsReply: true, email: 'a@b.jp' })?.message.email).toBe('a@b.jp')
  })

  it('rejects malformed or overlong emails', () => {
    expect(validateContact({ ...valid, email: 'not-an-email' })).toBeNull()
    expect(validateContact({ ...valid, email: 'a@b.jp\r\nBcc: x@y.z' })).toBeNull()
    expect(validateContact({ ...valid, email: `${'a'.repeat(250)}@b.jp` })).toBeNull()
  })

  it('treats anything but true as no reply wanted', () => {
    expect(validateContact({ ...valid, wantsReply: 'yes' })?.message.wantsReply).toBe(false)
  })

  it('only accepts subjects from the fixed list', () => {
    expect(validateContact({ ...valid, subject: 'Spam' })).toBeNull()
    expect(validateContact({ ...valid, subject: 'Collaboration' })).not.toBeNull()
  })

  it('requires a message of at most 2000 characters', () => {
    expect(validateContact({ ...valid, message: '   ' })).toBeNull()
    expect(validateContact({ ...valid, message: 'a'.repeat(2001) })).toBeNull()
    expect(validateContact({ ...valid, message: 'a'.repeat(2000) })).not.toBeNull()
  })

  it('requires a Turnstile token', () => {
    expect(validateContact({ ...valid, turnstileToken: '' })).toBeNull()
    expect(validateContact({ ...valid, turnstileToken: 'a'.repeat(2049) })).toBeNull()
  })
})

describe('isHoneypotFilled', () => {
  it('is true only when website holds non-blank text', () => {
    expect(isHoneypotFilled({ website: 'http://spam' })).toBe(true)
    expect(isHoneypotFilled({ website: '' })).toBe(false)
    expect(isHoneypotFilled({ website: '  ' })).toBe(false)
    expect(isHoneypotFilled({})).toBe(false)
    expect(isHoneypotFilled(null)).toBe(false)
  })
})
