import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Calendar, ExternalLink, Loader2 } from 'lucide-react'
import { useSEO } from '../hooks/useSEO'
import { SITE_URL } from '../data/config'
import { eventsSeo } from '../seo/pages'
import { events as staticEvents, isEventPast, isEventOngoing, sortNewestFirst, type Event } from '../data/events'
import { useRemoteEvents } from '../hooks/useRemoteEvents'
import { useLang } from '../context/LanguageContext'
import { useInView } from '../hooks/useInView'
import Lightbox from '../components/Lightbox'
import { FilterButton } from '../components/FilterButton'
import { revealDelayClass } from '../utils/animations'
import {
  StatusBadge, EventDateBlock, EventMeta, EventTags,
  EventsPageHeader, RemoteEventBadge,
} from '../components/events'
import { resolveAssetUrl } from '../utils/resolveAssetUrl'
import { parseEventDate } from '../utils/parseEventDate'

const EVENT_CARD_INVIEW_OPTS = { threshold: 0.1 }

type Filter = 'all' | 'upcoming' | 'ongoing' | 'past'

function EventBanner({ event, onViewPoster }: { event: Event; onViewPoster: () => void }) {
  const { t } = useLang()
  if (!event.bannerImage) return null
  return (
    <div className="relative -mx-6 -mt-6 mb-5 overflow-hidden rounded-t-2xl h-44">
      <img
        src={resolveAssetUrl(event.bannerImage)}
        alt={event.title}
        width={800}
        height={176}
        loading="lazy"
        decoding="async"
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        style={{ objectPosition: event.bannerPosition ?? '50% 40%' }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-kanade-charcoal/90" />
      {event.posterImage && (
        <button
          onClick={onViewPoster}
          className="absolute bottom-3 right-3 glass rounded-full px-3 py-1.5 text-xs text-kanade-sand/80 hover:text-kanade-sand transition-colors tracking-wide"
        >
          {t('ポスターを見る', 'View Poster')}
        </button>
      )}
    </div>
  )
}

function EventCard({ event, index, isRemote }: { event: Event; index: number; isRemote: boolean }) {
  const { t, lang } = useLang()
  const navigate = useNavigate()
  const { ref, inView } = useInView(EVENT_CARD_INVIEW_OPTS)
  const [showPoster, setShowPoster] = useState(false)

  const date = parseEventDate(event.date)
  const ongoing = isEventOngoing(event)
  const isPast = !ongoing && isEventPast(event)
  const posterImages = [event.bannerImage, event.posterImage]
    .filter((p): p is string => Boolean(p))
    .map(resolveAssetUrl)

  return (
    <>
      {showPoster && posterImages.length > 0 && (
        <Lightbox images={posterImages} startIndex={0} onClose={() => setShowPoster(false)} />
      )}
      <article
        ref={ref}
        className={`card group relative overflow-hidden ${isPast ? 'opacity-60' : ''} reveal-up ${revealDelayClass(index)}${inView ? ' is-visible' : ''}`}
      >
        <EventBanner event={event} onViewPoster={() => setShowPoster(true)} />
        <StatusBadge event={event} />

        <div className="flex gap-5">
          <EventDateBlock date={date} isPast={isPast} isOngoing={ongoing} lang={lang} />

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <h2 className={`font-serif text-xl font-light transition-colors duration-200 ${isPast ? '' : 'group-hover:text-kanade-blush'}`}>
                {event.title}
              </h2>
              {isRemote && <RemoteEventBadge />}
            </div>
            <EventMeta event={event} />
            <p className="text-kanade-sand/75 text-sm leading-relaxed mb-4">{event.description}</p>
            <div className="flex flex-col gap-3">
              <EventTags tags={event.tags} />
              <div className="flex justify-end">
                <button
                  onClick={() => navigate(`/events/${event.slug}`)}
                  className="btn-primary flex items-center gap-2 text-xs py-2 px-5"
                >
                  {t('イベント詳細', 'Event Info')}
                  <ExternalLink size={12} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
    </>
  )
}

const EVENTS_SEO = eventsSeo(SITE_URL)

export default function Events() {
  useSEO(EVENTS_SEO)
  const [filter, setFilter] = useState<Filter>('upcoming')
  const { t } = useLang()
  const { ref: filtersRef, inView: filtersInView } = useInView()
  const remoteState = useRemoteEvents()

  const remoteEvents = useMemo(
    () => (remoteState.status === 'success' ? remoteState.events : []),
    [remoteState],
  )
  const isLoading = remoteState.status === 'loading'

  // Static events win on slug or announcement-tweet collision — prevents duplicate
  // display if the bot also created an event (with its own slug format) for the same
  // announcement before the static file existed.
  const staticSlugs = useMemo(() => new Set(staticEvents.map(e => e.slug)), [])
  const staticTwitterLinks = useMemo(
    () => new Set(staticEvents.flatMap(e => (e.twitterLink ? [e.twitterLink] : []))),
    [],
  )

  const allEvents = useMemo(
    () => [
      ...staticEvents,
      ...remoteEvents.filter(e =>
        !staticSlugs.has(e.slug) && !(e.twitterLink && staticTwitterLinks.has(e.twitterLink)),
      ),
    ],
    [remoteEvents, staticSlugs, staticTwitterLinks],
  )

  const remoteSlugSet = useMemo(() => new Set(remoteEvents.map(e => e.slug)), [remoteEvents])

  const { ongoing, upcoming, past } = useMemo(() => ({
    ongoing:  allEvents.filter(e => isEventOngoing(e)),
    upcoming: allEvents.filter(e => !isEventPast(e) && !isEventOngoing(e)),
    past:     sortNewestFirst(allEvents.filter(e => isEventPast(e))),
  }), [allEvents])

  const filtered = useMemo(() => (
    filter === 'all'      ? allEvents :
    filter === 'upcoming' ? upcoming :
    filter === 'ongoing'  ? ongoing :
    past
  ), [filter, allEvents, ongoing, upcoming, past])

  const filterLabels = useMemo((): Record<Filter, string> => ({
    all:      t(`すべて (${allEvents.length})`,      `All (${allEvents.length})`),
    upcoming: t(`開催予定 (${upcoming.length})`,     `Upcoming (${upcoming.length})`),
    ongoing:  t(`開催中 (${ongoing.length})`,        `Ongoing (${ongoing.length})`),
    past:     t(`終了済み (${past.length})`,          `Past (${past.length})`),
  }), [t, allEvents.length, ongoing.length, upcoming.length, past.length])

  return (
    <>
      <EventsPageHeader />

      <div className="max-w-3xl mx-auto px-6 pb-24">
        <div
          ref={filtersRef}
          className={`flex items-center justify-center gap-2 mb-10 reveal-fade${filtersInView ? ' is-visible' : ''}`}
        >
          {(['all', 'upcoming', 'ongoing', 'past'] as Filter[]).map(f => (
            <FilterButton
              key={f}
              value={f}
              label={filterLabels[f]}
              isActive={filter === f}
              onClick={v => setFilter(v as Filter)}
            />
          ))}
          {isLoading && (
            <Loader2 size={14} className="text-kanade-lavender/50 animate-spin ml-1" />
          )}
        </div>

        <div className="flex flex-col gap-6">
          {filtered.length === 0 && !isLoading ? (
            <div className="card text-center py-16">
              <Calendar size={40} className="mx-auto text-kanade-lavender/30 mb-4" />
              <p className="text-kanade-sand/40 text-sm">
                {t('この種別のイベントはまだありません。', 'No events in this category yet.')}
              </p>
            </div>
          ) : (
            filtered.map((event, i) => (
              <EventCard
                key={event.id}
                event={event}
                index={i}
                isRemote={remoteSlugSet.has(event.slug)}
              />
            ))
          )}
        </div>

        <p className="text-center text-kanade-sand/30 text-xs mt-10 tracking-wider">
          {t(
            'イベント詳細は変更になる場合があります。最新情報はX（旧Twitter）でご確認ください。',
            'Event details are subject to change. Follow us on X for real-time updates.',
          )}
        </p>
      </div>
    </>
  )
}
