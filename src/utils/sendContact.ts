import { API_URL } from '../data/config'
import type { ContactPayload } from './contactForm'

/** What happened to a send, in the terms the Contact page shows. */
export type SendResult = 'ok' | 'invalid' | 'verifyFailed' | 'rateLimited' | 'failed'

export function resultForStatus(status: number): SendResult {
  if (status >= 200 && status < 300) return 'ok'
  if (status === 403) return 'verifyFailed'
  if (status === 429) return 'rateLimited'
  if (status === 400 || status === 413) return 'invalid'
  return 'failed'
}

export async function sendContact(
  payload: ContactPayload,
  fetchImpl: typeof fetch = fetch,
): Promise<SendResult> {
  try {
    const res = await fetchImpl(`${API_URL}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    return resultForStatus(res.status)
  } catch {
    return 'failed'
  }
}
