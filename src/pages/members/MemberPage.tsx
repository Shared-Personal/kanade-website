import { useMemo } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Globe, Sparkles, XIcon } from 'lucide-react'
import { getMemberBySlug } from '../../data/members'
import { events as staticEvents, isEventOngoing, isEventPast, mergeEvents, type Event } from '../../data/events'
import { memberEvents } from '../../data/memberEvents'
import { useRemoteEvents } from '../../hooks/useRemoteEvents'
import { useRoleLabels } from '../../hooks/useRoleLabels'
import { useSEO } from '../../hooks/useSEO'
import { useInView } from '../../hooks/useInView'
import { useLang, type Lang } from '../../context/LanguageContext'
import { memberSeo, notFoundSeo } from '../../seo/pages'
import { formatDateJa } from '../../seo/text'
import { SITE_URL, BASE_URL } from '../../data/config'
import { RoleBadge } from '../../components/RoleBadge'
import { fetchPriority } from '../../utils/fetchPriority'

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2026-12-01" → "2026年12月1日" / "Dec 1, 2026", from the date's own parts (no time zone shift). */
function formatEventDate(date: string, lang: Lang): string {
  if (lang === 'ja') return formatDateJa(date)
  const [y, m, d] = date.split('-').map(Number)
  return `${MONTHS_EN[m - 1]} ${d}, ${y}`
}

function PerformanceItem({ event }: { event: Event }) {
  const { t, lang } = useLang()
  const ongoing = isEventOngoing(event)
  const upcoming = !ongoing && !isEventPast(event)
  return (
    <li>
      <Link
        to={`/events/${event.slug}`}
        className="glass rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4
                   hover:border-kanade-lavender/30 transition-colors"
      >
        <span className="text-kanade-sand/60 text-xs tracking-wider shrink-0 sm:w-32">
          {formatEventDate(event.date, lang)}
        </span>
        <span className="font-serif text-kanade-cream font-light leading-snug flex-1">{event.title}</span>
        {ongoing ? (
          <span className="text-emerald-400 text-xs tracking-widest uppercase shrink-0">{t('開催中', 'Ongoing')}</span>
        ) : upcoming ? (
          <span className="text-kanade-blush text-xs tracking-widest uppercase shrink-0">{t('開催予定', 'Upcoming')}</span>
        ) : null}
      </Link>
    </li>
  )
}

export default function MemberPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const { t } = useLang()
  const roleLabels = useRoleLabels()
  const { ref: heroRef, inView: heroInView } = useInView()
  const remoteState = useRemoteEvents()

  const member = slug ? getMemberBySlug(slug) : undefined

  const performances = useMemo(() => {
    if (!member) return []
    const remote = remoteState.status === 'success' ? remoteState.events : []
    return memberEvents(member, mergeEvents(staticEvents, remote))
  }, [member, remoteState])

  const seo = useMemo(() => (member ? memberSeo(member, SITE_URL) : notFoundSeo(SITE_URL)), [member])
  useSEO(seo)

  if (!member) {
    return (
      <div className="pt-40 pb-24 text-center">
        <p className="text-kanade-sand/70 mb-6">{t('メンバーが見つかりません。', 'Member not found.')}</p>
        <Link to="/members" className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-5">
          <ArrowLeft size={14} />
          {t('メンバー一覧へ', 'Back to Members')}
        </Link>
      </div>
    )
  }

  const imagePosition = member.imagePosition ?? '50% 20%'

  return (
    <div className="max-w-3xl mx-auto px-6 pt-28 pb-24">
      <button
        onClick={() => navigate('/members')}
        className="glass rounded-full px-4 py-2 mb-8 inline-flex items-center gap-2 text-xs text-kanade-sand/70 hover:text-kanade-sand transition-colors"
      >
        <ArrowLeft size={14} />
        {t('メンバー一覧', 'All Members')}
      </button>

      <div ref={heroRef} className={`reveal-up${heroInView ? ' is-visible' : ''} space-y-8`}>
        <article className="card flex flex-col sm:flex-row gap-6">
          {member.image ? (
            // About the member card's shape, so imagePosition and imageZoom frame the photo the same way.
            <div className="w-full sm:w-72 aspect-[4/3] self-start rounded-xl overflow-hidden shrink-0">
              <img
                src={`${BASE_URL}${member.image}`}
                alt={member.name}
                width={576}
                height={432}
                decoding="async"
                {...fetchPriority('high')}
                className="w-full h-full object-cover"
                style={{
                  objectPosition: imagePosition,
                  ...(member.imageZoom && { transform: `scale(${member.imageZoom})`, transformOrigin: imagePosition }),
                }}
              />
            </div>
          ) : (
            <div
              className={`w-28 h-28 rounded-full bg-gradient-to-br ${member.color} shrink-0 self-center sm:self-start
                          flex items-center justify-center text-5xl font-serif text-kanade-cream/60 border border-white/10`}
              aria-hidden="true"
            >
              {member.name[0]}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <h1 className="font-serif text-3xl md:text-4xl font-light text-kanade-cream leading-tight">{member.name}</h1>
            <p className="text-kanade-sand/60 text-sm mt-1 mb-4">{member.nameJa}</p>

            <div className="flex flex-wrap gap-1 mb-5">
              {member.roles.map(role => (
                <RoleBadge key={role} role={role} label={roleLabels[role]} />
              ))}
            </div>

            <dl className="space-y-2 text-sm text-kanade-sand/75 mb-5">
              <div className="flex items-center gap-2">
                <Sparkles size={14} className="text-kanade-lavender/80 shrink-0" aria-hidden="true" />
                <dt className="sr-only">{t('ジョブ', 'Job')}</dt>
                <dd>{member.job}</dd>
              </div>
              <div className="flex items-center gap-2">
                <Globe size={14} className="text-kanade-lavender/80 shrink-0" aria-hidden="true" />
                <dt className="sr-only">{t('ワールド', 'World')}</dt>
                <dd>{member.world}</dd>
              </div>
            </dl>

            <p className="text-kanade-sand/80 leading-relaxed">{t(member.bioJa, member.bio)}</p>

            {member.twitterHandle && (
              <a
                href={`https://x.com/${member.twitterHandle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="glass inline-flex items-center gap-2 text-xs py-2 px-4 rounded-full mt-5
                           text-kanade-sand/75 hover:text-kanade-blush transition-colors"
              >
                <XIcon size={12} aria-hidden="true" />
                @{member.twitterHandle}
              </a>
            )}
          </div>
        </article>

        {performances.length > 0 && (
          <section className="card">
            <h2 className="font-serif text-lg font-light mb-4 text-kanade-sand/80 flex items-center gap-2">
              <CalendarDays size={16} className="text-kanade-lavender/80" aria-hidden="true" />
              {t('出演イベント', 'Performances')}
            </h2>
            <ul className="space-y-2">
              {performances.map(event => <PerformanceItem key={event.slug} event={event} />)}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
