import type { ContactNotifier } from './types'
import { sendContactEmail } from './emailNotifier'

/**
 * Every place a contact message is delivered. Add the Discord notifier here
 * when the bot exists; the route does not need to change.
 */
export function getContactNotifiers(): ContactNotifier[] {
  return [sendContactEmail]
}
