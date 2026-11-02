/**
 * Discord scheduled event IDs are 64-bit snowflakes (~1.4e18), larger than
 * Number.MAX_SAFE_INTEGER, so they must travel and be stored as digit strings.
 */
const DISCORD_REF_RE = /^\d{1,20}$/

export function isValidDiscordRef(value: unknown): value is string {
  return typeof value === 'string' && DISCORD_REF_RE.test(value)
}
