import type { Event } from '../data/events/types'
import { parseJstHoursMinutes } from '../utils/parseJstTime'
import { DEFAULT_OG_IMAGE_PATH, LOGO_PATH, SITE_DESCRIPTION_JA, SITE_NAME, TWITTER_URL } from './constants'
import { absoluteUrl } from './text'

const CLOCK_TIME = /\d{1,2}:\d{2}/

const pad = (n: number) => String(n).padStart(2, '0')

function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`
}

function jstDateTime(date: string, hours: number, minutes: number): string {
  return `${date}T${pad(hours)}:${pad(minutes)}+09:00`
}

/**
 * Only the end clock time is stored. An hour >= 24 (e.g. "24:00") rolls into the next day,
 * and an end at or before the start also means the event ends the next day.
 */
export function eventEndDate(event: Pick<Event, 'date' | 'time' | 'endTime'>): string | undefined {
  if (!event.endTime || !CLOCK_TIME.test(event.endTime)) return undefined
  const start = parseJstHoursMinutes(event.time)
  const end = parseJstHoursMinutes(event.endTime)
  const rolledOver = end.hours >= 24
  const hours = rolledOver ? end.hours - 24 : end.hours
  const overnight = rolledOver || end.hours * 60 + end.minutes <= start.hours * 60 + start.minutes
  return jstDateTime(overnight ? addDays(event.date, 1) : event.date, hours, end.minutes)
}

export function organizationJsonLd(siteUrl: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'PerformingGroup',
    '@id': `${siteUrl}/#organization`,
    name: SITE_NAME,
    url: `${siteUrl}/`,
    logo: absoluteUrl(siteUrl, LOGO_PATH),
    sameAs: [TWITTER_URL],
    description: SITE_DESCRIPTION_JA,
  }
}

export function websiteJsonLd(siteUrl: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    name: SITE_NAME,
    // Other names Google may show for the site, and match searches like "ff14 kanade" against.
    alternateName: 'FF14 KANADE',
    url: `${siteUrl}/`,
    inLanguage: ['ja', 'en'],
    publisher: { '@id': `${siteUrl}/#organization` },
  }
}

export function breadcrumbJsonLd(items: { name: string; path: string }[], siteUrl: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(siteUrl, item.path),
    })),
  }
}

/** A performer in structured data; `path` links to their profile page. */
export interface PerformerRef {
  name: string
  path?: string
}

export function eventJsonLd(event: Event, siteUrl: string, performers: PerformerRef[]): object {
  const url = absoluteUrl(siteUrl, `/events/${event.slug}`)
  const endDate = eventEndDate(event)
  const start = parseJstHoursMinutes(event.time)
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    description: event.description,
    url,
    startDate: jstDateTime(event.date, start.hours, start.minutes),
    ...(endDate && { endDate }),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
    location: { '@type': 'VirtualLocation', url, name: `${event.venue}, ${event.world}` },
    image: [absoluteUrl(siteUrl, event.bannerImage ?? DEFAULT_OG_IMAGE_PATH)],
    organizer: { '@type': 'PerformingGroup', name: SITE_NAME, url: `${siteUrl}/` },
    ...(performers.length > 0 && {
      performer: performers.map(p => ({
        '@type': 'Person',
        name: p.name,
        ...(p.path && { url: absoluteUrl(siteUrl, p.path) }),
      })),
    }),
    offers: {
      '@type': 'Offer',
      price: 0,
      priceCurrency: 'JPY',
      availability: 'https://schema.org/InStock',
      url,
    },
  }
}

export interface PersonInput {
  name: string
  alternateName: string
  path: string
  description: string
  jobTitle: string[]
  image?: string
  sameAs: string[]
}

/** A member's profile: a Person who is a member of KANADE. */
export function personJsonLd(person: PersonInput, siteUrl: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: person.name,
    alternateName: person.alternateName,
    url: absoluteUrl(siteUrl, person.path),
    description: person.description,
    jobTitle: person.jobTitle,
    ...(person.image && { image: person.image }),
    ...(person.sameAs.length > 0 && { sameAs: person.sameAs }),
    memberOf: { '@id': `${siteUrl}/#organization` },
  }
}
