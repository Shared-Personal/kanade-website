import { describe, it, expect, vi } from 'vitest'
import { sendContact, resultForStatus } from '../sendContact'
import { buildContactPayload, EMPTY_CONTACT_FORM } from '../contactForm'

const payload = buildContactPayload(EMPTY_CONTACT_FORM, { turnstileToken: 'tok', website: '' })

describe('resultForStatus', () => {
  it('maps worker statuses to what the page shows', () => {
    expect(resultForStatus(200)).toBe('ok')
    expect(resultForStatus(400)).toBe('invalid')
    expect(resultForStatus(413)).toBe('invalid')
    expect(resultForStatus(403)).toBe('verifyFailed')
    expect(resultForStatus(429)).toBe('rateLimited')
    expect(resultForStatus(502)).toBe('failed')
    expect(resultForStatus(500)).toBe('failed')
  })
})

describe('sendContact', () => {
  it('POSTs JSON to /contact', async () => {
    const fetchImpl = vi.fn(async () => new Response('{"ok":true}', { status: 200 }))
    expect(await sendContact(payload, fetchImpl)).toBe('ok')
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toMatch(/\/contact$/)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual(payload)
  })

  it('reports a network error as failed', async () => {
    const fetchImpl = vi.fn(async () => { throw new TypeError('offline') })
    expect(await sendContact(payload, fetchImpl)).toBe('failed')
  })
})
