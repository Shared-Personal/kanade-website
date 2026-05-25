import type { D1Event, EventResponse } from './types'

function parseJsonArray<T>(raw: string | null): T[] {
  if (!raw) return []
  try { return JSON.parse(raw) as T[] }
  catch { return [] }
}

function parseJsonField<T>(raw: string | null): T | undefined {
  if (!raw) return undefined
  try { return JSON.parse(raw) as T }
  catch { return undefined }
}

export function mapD1EventToResponse(row: D1Event): EventResponse {
  return {
    id: row.id,
    slug: row.slug,
    source: row.source,
    title: row.title,
    date: row.date,
    time: row.time,
    ...(row.end_time         ? { endTime: row.end_time }               : {}),
    venue: row.venue,
    world: row.world,
    description: row.description,
    ...(row.full_description ? { fullDescription: row.full_description } : {}),
    ...(row.ticket_link      ? { ticketLink: row.ticket_link }          : {}),
    ...(row.twitter_link     ? { twitterLink: row.twitter_link }        : {}),
    ...(row.stream_link      ? { streamLink: row.stream_link }          : {}),
    ...(row.banner_image     ? { bannerImage: row.banner_image }        : {}),
    ...(row.banner_position  ? { bannerPosition: row.banner_position }  : {}),
    ...(row.poster_image     ? { posterImage: row.poster_image }        : {}),
    tags: parseJsonArray<string>(row.tags),
    memberIds: parseJsonArray<number>(row.member_ids).length > 0
      ? parseJsonArray<number>(row.member_ids)
      : undefined,
    screenshots: parseJsonField<Array<{ src: string; caption?: string }>>(row.screenshots),
  }
}
