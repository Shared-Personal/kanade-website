import { isSafeImage, isSafeLink } from './validateUrl'
import { isValidDiscordRef } from './discordRef'
import { LIMITS, checkString, firstError, isPlainObject } from './validateFields'

/**
 * Type and size checks for the fields the bot sends on both create (POST) and
 * update (PATCH). Every field is optional here; create adds its required-field check.
 */
export function checkBotFields(body: Record<string, unknown>): string | null {
  return firstError(
    checkString('title', body.title, LIMITS.title),
    checkString('event_start', body.event_start, LIMITS.isoDatetime),
    checkString('event_end', body.event_end, LIMITS.isoDatetime),
    checkString('location', body.location, LIMITS.location),
    checkString('description', body.description, LIMITS.description),
    checkString('poster_image', body.poster_image, LIMITS.url),
    checkImageUrl('poster_image', body.poster_image),
  )
}

/** An empty title is never valid, even though the field itself is optional on PATCH. */
export function checkTitleNotBlank(title: unknown): string | null {
  return typeof title === 'string' && !title.trim() ? 'title must be a non-empty string' : null
}

/** Empty is allowed (clears the image); anything else must be a safe image URL. */
function checkImageUrl(field: string, value: unknown): string | null {
  if (typeof value !== 'string' || value === '' || isSafeImage(value)) return null
  return `${field} must be an https:// URL or a relative path`
}

/** Returns an error message for an invalid bot create payload, or null if valid. */
export function validateBotCreate(body: unknown): string | null {
  if (!isPlainObject(body)) return 'Body must be a JSON object'
  if (!body.title || !body.event_start || !body.event_end) {
    return 'title, event_start, and event_end are required'
  }
  const fieldError = checkTitleNotBlank(body.title)
    ?? checkBotFields(body)
    ?? checkString('tweet_url', body.tweet_url, LIMITS.url)
    ?? checkString('banner_image', body.banner_image, LIMITS.url)
    ?? checkImageUrl('banner_image', body.banner_image)
    ?? checkString('full_description', body.full_description, LIMITS.fullDescription)
  if (fieldError) return fieldError

  if (body.tweet_url && !isSafeLink(body.tweet_url as string)) {
    return 'tweet_url must be an https:// URL'
  }
  if (body.discord_event_ref !== undefined && !isValidDiscordRef(body.discord_event_ref)) {
    return 'discord_event_ref must be a string of digits'
  }
  return null
}
