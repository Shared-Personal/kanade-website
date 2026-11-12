import { isSafeImage, isSafeLink } from './validateUrl'
import { isValidDiscordRef } from './discordRef'
import { LIMITS, checkString, firstError, isPlainObject } from './validateFields'

/** Returns an error message for an invalid bot create payload, or null if valid. */
export function validateBotCreate(body: unknown): string | null {
  if (!isPlainObject(body)) return 'Body must be a JSON object'
  if (!body.title || !body.event_start || !body.event_end) {
    return 'title, event_start, and event_end are required'
  }
  if (typeof body.title === 'string' && !body.title.trim()) {
    return 'title must be a non-empty string'
  }
  const typeError = firstError(
    checkString('title', body.title, LIMITS.title),
    checkString('event_start', body.event_start, LIMITS.isoDatetime),
    checkString('event_end', body.event_end, LIMITS.isoDatetime),
    checkString('location', body.location, LIMITS.location),
    checkString('description', body.description, LIMITS.description),
    checkString('tweet_url', body.tweet_url, LIMITS.url),
    checkString('poster_image', body.poster_image, LIMITS.url),
  )
  if (typeError) return typeError

  if (body.tweet_url && !isSafeLink(body.tweet_url as string)) {
    return 'tweet_url must be an https:// URL'
  }
  if (body.poster_image && !isSafeImage(body.poster_image as string)) {
    return 'poster_image must be an https:// URL or a relative path'
  }
  if (body.discord_event_ref !== undefined && !isValidDiscordRef(body.discord_event_ref)) {
    return 'discord_event_ref must be a string of digits'
  }
  return null
}
