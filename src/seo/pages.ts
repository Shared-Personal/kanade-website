import type { Event } from '../data/events/types'
import { members, type Member } from '../data/members'
import { DEFAULT_IMAGE_ALT, DEFAULT_OG_IMAGE_PATH, SITE_DESCRIPTION_JA } from './constants'
import { breadcrumbJsonLd, eventJsonLd, organizationJsonLd, websiteJsonLd } from './jsonLd'
import { absoluteUrl, formatDateJa, truncate } from './text'
import type { PageSeo } from './types'

function page(siteUrl: string, path: string, title: string, description: string, extra: Partial<PageSeo> = {}): PageSeo {
  return {
    path,
    url: absoluteUrl(siteUrl, path),
    title,
    description,
    image: absoluteUrl(siteUrl, DEFAULT_OG_IMAGE_PATH),
    imageAlt: DEFAULT_IMAGE_ALT,
    type: 'website',
    jsonLd: [],
    ...extra,
  }
}

export function homeSeo(siteUrl: string): PageSeo {
  return page(
    siteUrl,
    '/',
    'KANADE | ファイナルファンタジーXIV パフォーミンググループ',
    `${SITE_DESCRIPTION_JA} Final Fantasy XIV performing group — where music meets movement.`,
    { jsonLd: [organizationJsonLd(siteUrl), websiteJsonLd(siteUrl)] },
  )
}

export function eventsSeo(siteUrl: string): PageSeo {
  return page(
    siteUrl,
    '/events',
    'イベント | KANADE',
    'KANADEの演奏会・ライブイベントの開催予定とこれまでのイベント一覧。Upcoming and past KANADE live performances in Final Fantasy XIV.',
  )
}

export function membersSeo(siteUrl: string): PageSeo {
  return page(
    siteUrl,
    '/members',
    'メンバー | KANADE',
    '演奏者・ハウジング・MC・スタッフなど、KANADEのメンバーを紹介します。Meet the performers, artists and crew of KANADE.',
  )
}

export function gallerySeo(siteUrl: string): PageSeo {
  return page(
    siteUrl,
    '/gallery',
    'ギャラリー | KANADE',
    'KANADEのイベントやライブのスクリーンショットギャラリー。Screenshots from KANADE events in Eorzea.',
  )
}

export function contactSeo(siteUrl: string): PageSeo {
  return page(
    siteUrl,
    '/contact',
    'お問い合わせ | KANADE',
    'KANADEへのお問い合わせはこちらから。Get in touch with KANADE, a Final Fantasy XIV performing group.',
  )
}

export function notFoundSeo(siteUrl: string): PageSeo {
  return page(
    siteUrl,
    '/404',
    'ページが見つかりません | KANADE',
    'お探しのページは見つかりませんでした。The page you were looking for could not be found.',
    { noindex: true },
  )
}

export function adminSeo(siteUrl: string): PageSeo {
  return page(siteUrl, '/admin', '管理 | KANADE', 'KANADE admin', { noindex: true })
}

const memberById = new Map(members.map(m => [m.id, m]))

export function eventSeo(event: Event, siteUrl: string): PageSeo {
  const path = `/events/${event.slug}`
  const performers = (event.memberIds ?? [])
    .map(id => memberById.get(id))
    .filter((m): m is Member => m !== undefined)
  return page(
    siteUrl,
    path,
    `${event.title} | KANADE`,
    truncate(`${formatDateJa(event.date)} ${event.time}｜${event.venue}（${event.world}）｜${event.description}`),
    {
      type: 'article',
      image: absoluteUrl(siteUrl, event.bannerImage ?? DEFAULT_OG_IMAGE_PATH),
      imageAlt: event.title,
      jsonLd: [
        eventJsonLd(event, siteUrl, performers),
        breadcrumbJsonLd(
          [
            { name: 'ホーム', path: '/' },
            { name: 'イベント', path: '/events' },
            { name: event.title, path },
          ],
          siteUrl,
        ),
      ],
    },
  )
}
