import type { Event } from '../data/events/types'

export interface EditForm {
  description: string
  fullDescription: string
  venue: string
  world: string
  tags: string           // comma-separated: "Concert, Summer"
  bannerImage: string
  bannerPosition: string
  posterImage: string
  twitterLink: string
  streamLink: string
  ticketLink: string
  memberIds: string      // comma-separated numbers: "1, 2, 3"
}

export function emptyForm(event: Event): EditForm {
  return {
    description:     event.description ?? '',
    fullDescription: event.fullDescription ?? '',
    venue:           event.venue ?? '',
    world:           event.world ?? '',
    tags:            (event.tags ?? []).join(', '),
    bannerImage:     event.bannerImage ?? '',
    bannerPosition:  event.bannerPosition ?? '',
    posterImage:     event.posterImage ?? '',
    twitterLink:     event.twitterLink ?? '',
    streamLink:      event.streamLink ?? '',
    ticketLink:      event.ticketLink ?? '',
    memberIds:       (event.memberIds ?? []).join(', '),
  }
}

function toBody(form: EditForm) {
  return {
    description:     form.description.trim(),
    fullDescription: form.fullDescription.trim(),
    venue:           form.venue.trim(),
    world:           form.world.trim(),
    tags:            form.tags.split(',').map(s => s.trim()).filter(Boolean),
    bannerImage:     form.bannerImage.trim(),
    bannerPosition:  form.bannerPosition.trim(),
    posterImage:     form.posterImage.trim(),
    twitterLink:     form.twitterLink.trim(),
    streamLink:      form.streamLink.trim(),
    ticketLink:      form.ticketLink.trim(),
    memberIds:       form.memberIds.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n)),
  }
}

export type PatchBody = Partial<ReturnType<typeof toBody>>

/**
 * Only the fields the admin changed, trimmed. An emptied field is sent as an
 * empty string (or empty list), which clears it on the server. Untouched fields
 * are left out, so a save never writes back old values over changes the bot made
 * after the form was opened (that would also point the event at an archived image).
 */
export function buildPatchBody(form: EditForm, original: EditForm): PatchBody {
  const before: Record<string, unknown> = toBody(original)
  return Object.fromEntries(
    Object.entries(toBody(form)).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(before[key])),
  )
}
