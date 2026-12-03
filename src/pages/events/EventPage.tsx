import { useState, useMemo } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ExternalLink, ArrowLeft, Users,
  XIcon, MonitorPlay,
} from 'lucide-react'
import { events as staticEvents, getEventBySlug, isEventPast, isEventOngoing, mergeEvents } from '../../data/events'
import { useSEO } from '../../hooks/useSEO'
import { SITE_URL } from '../../data/config'
import { eventSeo, notFoundSeo } from '../../seo/pages'
import { resolveAssetUrl } from '../../utils/resolveAssetUrl'
import { parseEventDate } from '../../utils/parseEventDate'
import { members, memberPath, type Member } from '../../data/members'
import { RoleBadge } from '../../components/RoleBadge'
import { useLang } from '../../context/LanguageContext'
import { useInView } from '../../hooks/useInView'
import Lightbox from '../../components/Lightbox'
import { EventDateBlock, EventMeta, EventTags } from '../../components/events'
import { parseHashtags } from '../../utils/parseHashtags'
import { useRemoteEvents } from '../../hooks/useRemoteEvents'
import { safeExternalUrl } from '../../utils/safeExternalUrl'
import { fetchPriority } from '../../utils/fetchPriority'

/** Renders text with hashtags linked to their X hashtag search page. */
function HashtagText({ text }: { text: string }) {
  return (
    <>
      {parseHashtags(text).map((segment, i) =>
        segment.type === 'hashtag' ? (
          <a
            key={i}
            href={segment.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-kanade-gold/90 hover:text-kanade-gold transition-colors"
          >
            {segment.value}
          </a>
        ) : (
          segment.value
        ),
      )}
    </>
  )
}

interface EventImageGridProps {
  title: string
  srcs: string[]
  lightboxOffset: number
  onOpen: (index: number) => void
  captions?: (string | undefined)[]
  layout?: 'auto' | 'fixed'
}

function EventImageGrid({ title, srcs, lightboxOffset, onOpen, captions = [], layout = 'fixed' }: EventImageGridProps) {
  const gridClass = layout === 'auto'
    ? srcs.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
    : 'grid-cols-2 sm:grid-cols-3'
  return (
    <div className="card">
      <h2 className="font-serif text-lg font-light mb-4 text-kanade-sand/80">{title}</h2>
      <div className={`grid gap-3 ${gridClass}`}>
        {srcs.map((src, i) => (
          <button
            // Banner and poster can be the same URL, so src alone is not a unique key.
            key={`${i}-${src}`}
            onClick={() => onOpen(lightboxOffset + i)}
            className={`relative overflow-hidden rounded-xl group cursor-zoom-in${layout === 'fixed' ? ' aspect-video' : ''}`}
          >
            <img
              src={src}
              alt={captions[i] ?? `Image ${i + 1}`}
              loading="lazy"
              decoding="async"
              className={`transition-transform duration-500 group-hover:scale-105${layout === 'fixed' ? ' w-full h-full object-cover' : ' w-full object-cover'}`}
            />
            {captions[i] && layout === 'fixed' && (
              <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-2 py-1 text-xs text-kanade-sand/80 translate-y-full group-hover:translate-y-0 transition-transform duration-200">
                {captions[i]}
              </div>
            )}
            {layout === 'auto' && (
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 rounded-xl" />
            )}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function EventDetail() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const { t, lang } = useLang()
  const { ref: heroRef, inView: heroInView } = useInView()
  const { ref: bodyRef, inView: bodyInView } = useInView()
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  const memberMap = useMemo(() => new Map(members.map(m => [m.id, m])), [])

  const remoteState = useRemoteEvents()
  const staticEvent = slug ? getEventBySlug(slug) : undefined
  const remoteEvent = useMemo(() => {
    if (staticEvent) return undefined
    if (remoteState.status !== 'success') return undefined
    // Same merge as the Events list, so a bot copy of a built-in event has no page of its own.
    return mergeEvents(staticEvents, remoteState.events).find(e => e.slug === slug)
  }, [staticEvent, remoteState, slug])

  const event = staticEvent ?? remoteEvent

  const seo = useMemo(() => {
    if (event) return eventSeo(event, SITE_URL)
    if (remoteState.status === 'loading') return null
    return notFoundSeo(SITE_URL)
  }, [event, remoteState.status])
  useSEO(seo)

  if (!event) {
    if (remoteState.status === 'loading') {
      return (
        <div className="pt-40 pb-24 text-center">
          <p className="text-kanade-sand/30 text-sm animate-pulse">
            {t('読み込み中...', 'Loading...')}
          </p>
        </div>
      )
    }
    return (
      <div className="pt-40 pb-24 text-center">
        <p className="text-kanade-sand/70 mb-6">{t('イベントが見つかりません。', 'Event not found.')}</p>
        <Link to="/events" className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-5">
          <ArrowLeft size={14} />
          {t('イベント一覧へ', 'Back to Events')}
        </Link>
      </div>
    )
  }

  const ongoing = isEventOngoing(event)
  const isPast = !ongoing && isEventPast(event)
  const date = parseEventDate(event.date)

  // Remote (bot-synced) events supply these links, so only render http(s) URLs.
  const streamLink = safeExternalUrl(event.streamLink)
  const ticketLink = safeExternalUrl(event.ticketLink)
  const twitterLink = safeExternalUrl(event.twitterLink)

  const eventMembers = (event.memberIds ?? [])
    .map(id => memberMap.get(id))
    .filter((m): m is Member => m !== undefined)

  const posterImages = [event.bannerImage, event.posterImage]
    .filter((p): p is string => Boolean(p))
    .map(resolveAssetUrl)
  const screenshotSrcs = (event.screenshots ?? []).map(s => resolveAssetUrl(s.src))

  return (
    <>
      {lightboxIndex !== null && (
        <Lightbox
          images={[...posterImages, ...screenshotSrcs]}
          alts={[
            ...posterImages.map((_, i) => i === 0 ? event.title : `${event.title} poster ${i + 1}`),
            ...(event.screenshots ?? []).map(s => s.caption ?? event.title),
          ]}
          startIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}

      {/* Hero banner */}
      <div className="relative w-full h-80 md:h-[34rem] overflow-hidden">
        {event.bannerImage ? (
          <>
            <img
              src={resolveAssetUrl(event.bannerImage)}
              alt={event.title}
              width={1600}
              height={900}
              decoding="async"
              {...fetchPriority('high')}
              className="w-full h-full object-cover"
              style={{ objectPosition: event.bannerPosition ?? '50% 40%' }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-kanade-charcoal" />
          </>
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-kanade-deep to-kanade-charcoal" />
        )}

        <button
          onClick={() => navigate('/events')}
          className="absolute top-20 left-6 z-10 glass rounded-full px-4 py-2 flex items-center gap-2 text-xs text-kanade-sand/70 hover:text-kanade-sand transition-colors"
        >
          <ArrowLeft size={14} />
          {t('戻る', 'Back')}
        </button>

        <div className="absolute top-6 right-6">
          {ongoing ? (
            <div className="glass rounded-full px-3 py-1.5 flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 text-xs tracking-widest uppercase">
                {t('開催中', 'Ongoing')}
              </span>
            </div>
          ) : !isPast ? (
            <div className="glass rounded-full px-3 py-1.5 flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-kanade-blush animate-pulse" />
              <span className="text-kanade-blush text-xs tracking-widest uppercase">
                {t('開催予定', 'Upcoming')}
              </span>
            </div>
          ) : (
            <div className="glass rounded-full px-3 py-1.5">
              <span className="text-kanade-sand/40 text-xs tracking-widest uppercase">
                {t('終了', 'Past')}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 pb-24 -mt-8">
        {/* Title block */}
        <div ref={heroRef} className={`reveal-up${heroInView ? ' is-visible' : ''} mb-10`}>
          <div className="card">
            <div className="flex gap-5 flex-wrap sm:flex-nowrap">
              <EventDateBlock date={date} isPast={isPast} isOngoing={false} lang={lang} />

              <div className="flex-1 min-w-0">
                <h1 className="font-serif text-2xl md:text-3xl font-light mb-3 leading-snug">
                  {event.title}
                </h1>

                <EventMeta event={event} />

                <div className="mb-5">
                  <EventTags tags={event.tags} />
                </div>

                <div className="flex flex-wrap gap-3">
                  {streamLink && (
                    <a
                      href={streamLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-5"
                    >
                      <MonitorPlay size={13} />
                      {t('配信を見る', 'Watch Stream')}
                    </a>
                  )}
                  {ticketLink && (
                    <a
                      href={ticketLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-5"
                    >
                      <ExternalLink size={13} />
                      {t('チケット', 'Tickets')}
                    </a>
                  )}
                  {twitterLink && (
                    <a
                      href={twitterLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="glass inline-flex items-center gap-2 text-xs py-2 px-5 rounded-full
                                 text-kanade-sand/75 hover:text-kanade-sand transition-colors"
                    >
                      <XIcon size={13} />
                      {t('Xで見る', 'View on X')}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div ref={bodyRef} className={`reveal-up reveal-delay-1${bodyInView ? ' is-visible' : ''} flex flex-col gap-8`}>
          {event.fullDescription && (
            <div className="card">
              <h2 className="font-serif text-lg font-light mb-4 text-kanade-sand/80">
                {t('イベント詳細', 'About this Event')}
              </h2>
              <div className="text-kanade-sand/75 text-sm leading-relaxed whitespace-pre-line">
                <HashtagText text={event.fullDescription} />
              </div>
            </div>
          )}

          {posterImages.length > 0 && (
            <EventImageGrid
              title={t('ポスター・バナー', 'Posters & Banners')}
              srcs={posterImages}
              lightboxOffset={0}
              onOpen={setLightboxIndex}
              layout="auto"
            />
          )}

          {eventMembers.length > 0 && (
            <div className="card">
              <h2 className="font-serif text-lg font-light mb-4 text-kanade-sand/80 flex items-center gap-2">
                <Users size={16} className="text-kanade-lavender/80" />
                {t('出演メンバー', 'Featured Members')}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {eventMembers.map(member => (
                  <Link
                    key={member.id}
                    to={memberPath(member)}
                    className={`glass rounded-xl p-3 bg-gradient-to-br ${member.color} hover:opacity-80 transition-opacity`}
                  >
                    <p className="font-serif text-sm font-light text-kanade-cream">{member.name}</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {member.roles.map(role => (
                        <RoleBadge key={role} role={role} label={role} />
                      ))}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {screenshotSrcs.length > 0 && (
            <EventImageGrid
              title={t('スクリーンショット', 'Screenshots')}
              srcs={screenshotSrcs}
              lightboxOffset={posterImages.length}
              onOpen={setLightboxIndex}
              captions={(event.screenshots ?? []).map(s => s.caption)}
              layout="fixed"
            />
          )}
        </div>
      </div>
    </>
  )
}
