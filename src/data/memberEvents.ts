import { sortNewestFirst, type Event } from './events'
import type { Member } from './members'

/**
 * Events `member` appears in, most recent first: those listing them in memberIds,
 * plus any the member lists in eventIds.
 */
export function memberEvents(member: Pick<Member, 'id' | 'eventIds'>, events: readonly Event[]): Event[] {
  const listed = new Set(member.eventIds ?? [])
  return sortNewestFirst(events.filter(e => e.memberIds?.includes(member.id) || listed.has(e.id)))
}
