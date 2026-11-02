import type { BotEventPayload } from './types'
import { isSafeImage, isSafeLink } from './validateUrl'
import { isValidDiscordRef } from './discordRef'

/** Returns an error message for an invalid bot create payload, or null if valid. */
export function validateBotCreate(body: BotEventPayload): string | null {
  if (!body.title || !body.event_start || !body.event_end) {
    return 'title, event_start, and event_end are required'
  }
  if (body.tweet_url && !isSafeLink(body.tweet_url)) {
    return 'tweet_url must be an https:// URL'
  }
  if (body.poster_image && !isSafeImage(body.poster_image)) {
    return 'poster_image must be an https:// URL or a relative path'
  }
  if (body.discord_event_ref !== undefined && !isValidDiscordRef(body.discord_event_ref)) {
    return 'discord_event_ref must be a string of digits'
  }
  if (body.description !== undefined && typeof body.description !== 'string') {
    return 'description must be a string'
  }
  return null
}
