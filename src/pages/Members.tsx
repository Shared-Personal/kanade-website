import React, { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useSEO } from '../hooks/useSEO'
import { membersSeo } from '../seo/pages'
import { BASE_URL as BASE, SITE_URL } from '../data/config'

function XLogo({ size = 11 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 1200 1227" fill="currentColor" aria-hidden="true">
      <path d="M714.163 519.284 1160.89 0h-105.86L667.137 450.887 357.328 0H0l468.492 681.821L0 1226.37h105.866l409.625-476.152 327.181 476.152H1200L714.163 519.284ZM569.165 687.828l-47.468-67.894-377.686-540.24h162.604l304.797 435.991 47.468 67.894 396.2 566.721H892.476L569.165 687.828Z" />
    </svg>
  )
}
import { members, memberPath, type MemberRole } from '../data/members'
import { useRoleLabels } from '../hooks/useRoleLabels'
import { useLang } from '../context/LanguageContext'
import { useInView } from '../hooks/useInView'
import { revealDelayClass } from '../utils/animations'
import { FilterButton } from '../components/FilterButton'
import { RoleBadge } from '../components/RoleBadge'

const MEMBER_CARD_INVIEW_OPTS = { threshold: 0.1 }

const FLIP_MS = 500
const FLIP_HALF_MS = FLIP_MS / 2
// Point-symmetric ease-in-out: the card is edge-on (90°) at exactly half the duration.
// The default `ease` curve is lopsided and reaches 90° at ~30%, which left the card blank
// between the front turning away and the back's delayed visibility switch.
const FLIP_EASING = 'cubic-bezier(0.45, 0, 0.55, 1)'
const CONTENT_FADE_MS = 150
// Incoming contents fade in over the last stretch of the turn, landing as the card settles flat.
const CONTENT_FADE_IN_DELAY_MS = FLIP_MS - CONTENT_FADE_MS
const CARD_MIN_HEIGHT = '320px'
// `visibility` toggling (not display:none) is intentional: display:none removes the element
// from the stacking context and breaks the CSS 3D flip — the rotated back face disappears
// instead of rotating into view. visibility preserves layout while hiding the face.
// The switch is delayed to the halfway point (90°, card edge-on); switching at once would
// hide the front before it turns, leaving the card blank for the first half of the flip.
const CARD_FACE_STYLE: React.CSSProperties = {
  background: 'rgba(255,255,255,0.05)',
  boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
  backfaceVisibility: 'hidden',
  WebkitBackfaceVisibility: 'hidden',
  transition: `visibility 0s linear ${FLIP_HALF_MS}ms`,
}

// Only the face's shell (background + border) visibly rotates. Its contents — above all
// the portrait — fade out as the turn begins and the incoming face's contents fade in
// as it settles, so the photo is never seen spinning in 3D.
function faceContentStyle(shown: boolean): React.CSSProperties {
  return {
    opacity: shown ? 1 : 0,
    transition: `opacity ${CONTENT_FADE_MS}ms ease-out ${shown ? CONTENT_FADE_IN_DELAY_MS : 0}ms`,
  }
}

function PageHeader() {
  const { t } = useLang()
  const { ref, inView } = useInView()
  return (
    <section className="pt-32 pb-12 px-6 text-center">
      <div ref={ref} className={`reveal-up${inView ? ' is-visible' : ''}`}>
        <p className="text-kanade-lavender/80 tracking-[0.4em] text-xs uppercase mb-4 font-sans">
          {t('アンサンブル', 'The Ensemble')}
        </p>
        <h1 className="section-title">{t('メンバー', 'Our Members')}</h1>
        <div className="section-divider" />
        <p className="text-kanade-sand/70 max-w-xl mx-auto text-sm leading-relaxed">
          {t(
            `KANADEは${members.length}名の仲間で構成されています。ステージパフォーマーやバード奏者から、ハウジングアーティスト、MC、マネージャー、ストリーマーまで多彩なメンバーが揃っています。`,
            `KANADE is made up of ${members.length} dedicated individuals — from stage performers and Bards to housing artists, MCs, managers, and streamers.`
          )}
        </p>
      </div>
    </section>
  )
}

function MemberCard({ member, roleLabels, index }: { member: typeof members[0]; roleLabels: Record<MemberRole, string>; index: number }) {
  const [flipped, setFlipped] = useState(false)
  const { t } = useLang()
  const { ref, inView } = useInView(MEMBER_CARD_INVIEW_OPTS)
  const delayClass = revealDelayClass(index)

  const profileLink = (
    <Link
      to={memberPath(member)}
      className="hover:text-kanade-lavender transition-colors duration-200 underline underline-offset-4 decoration-kanade-lavender/40"
      onClick={e => e.stopPropagation()}
      onKeyDown={e => e.stopPropagation()}
    >
      {member.name}
    </Link>
  )

  return (
    <div
      ref={ref}
      id={`member-${member.id}`}
      className={`cursor-pointer reveal-scale ${delayClass}${inView ? ' is-visible' : ''}`}
      style={{ perspective: '1000px' }}
      onClick={() => setFlipped(v => !v)}
      role="button"
      tabIndex={0}
      onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && setFlipped(v => !v)}
      aria-label={`${member.name} — ${t('クリックして紹介を読む', 'click to read bio')}`}
    >
      <div aria-live="polite" className="sr-only">
        {flipped ? t('カードが裏返りました。', 'Card flipped. Showing bio.') : ''}
      </div>
      <div
        className="relative w-full"
        style={{
          transformStyle: 'preserve-3d',
          transition: `transform ${FLIP_MS}ms ${FLIP_EASING}`,
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          minHeight: CARD_MIN_HEIGHT,
        }}
      >
        {/* Front */}
        <div
          className="absolute inset-0 rounded-2xl flex flex-col items-center justify-center text-center p-6 border border-white/8"
          style={{ ...CARD_FACE_STYLE, visibility: flipped ? 'hidden' : 'visible' }}
        >
          {/* flex-1 + min-h-0 keep this wrapper bounded by the face, so the avatar box can
              still shrink to fit the card as it did before the wrapper existed. */}
          <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center" style={faceContentStyle(!flipped)}>
          {/* Avatar */}
          {member.image ? (
            <div className="w-full h-52 rounded-xl overflow-hidden mb-4">
              <img
                src={`${BASE}${member.image}`}
                alt={member.name}
                width={400}
                height={208}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
                style={{
                  objectPosition: member.imagePosition ?? '50% 20%',
                  ...(member.imageZoom && {
                    transform: `scale(${member.imageZoom})`,
                    transformOrigin: member.imagePosition ?? '50% 20%',
                  }),
                }}
              />
            </div>
          ) : (
            <div
              className={`w-20 h-20 rounded-full bg-gradient-to-br ${member.color}
                          flex items-center justify-center mb-4 text-3xl font-serif text-kanade-cream/60
                          border border-white/10 shadow-lg`}
            >
              {member.name[0]}
            </div>
          )}

          <h2 className="font-serif text-lg text-kanade-cream font-light mb-1">{profileLink}</h2>

          {/* Role badges */}
          <div className="flex flex-wrap justify-center gap-1 mt-1">
            {member.roles.map(role => (
              <RoleBadge key={role} role={role} label={roleLabels[role]} />
            ))}
          </div>

          {member.twitterHandle ? (
            <a
              href={`https://x.com/${member.twitterHandle}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={e => e.stopPropagation()}
              className="flex items-center gap-1 text-kanade-sand/70 hover:text-kanade-blush transition-colors duration-200 text-xs mt-2"
            >
              <XLogo size={11} />
              @{member.twitterHandle}
            </a>
          ) : (
            /* Reserves the handle row's height so cards stay aligned until every
               member has a twitterHandle. */
            <div className="text-xs leading-normal mt-2" aria-hidden="true">&nbsp;</div>
          )}

          <p className="text-kanade-sand/30 text-xs mt-4">
            {t('クリックして紹介を読む', 'Click to read bio')}
          </p>
          </div>
        </div>

        {/* Back */}
        <div
          className="absolute inset-0 rounded-2xl flex flex-col justify-center p-6 border border-white/8"
          style={{ ...CARD_FACE_STYLE, transform: 'rotateY(180deg)', visibility: flipped ? 'visible' : 'hidden' }}
        >
          <div className="flex min-h-0 flex-1 flex-col" style={faceContentStyle(flipped)}>
          <div className="flex flex-wrap gap-1 mb-3">
            {member.roles.map(role => (
              <RoleBadge key={role} role={role} label={roleLabels[role]} />
            ))}
          </div>
          <h2 className="font-serif text-lg text-kanade-cream font-light mb-3">{profileLink}</h2>
          <p className="text-kanade-sand/75 text-sm leading-relaxed flex-1">{t(member.bioJa, member.bio)}</p>
          <div className="flex items-center justify-between gap-3 mt-4">
            <Link
              to={memberPath(member)}
              onClick={e => e.stopPropagation()}
              onKeyDown={e => e.stopPropagation()}
              className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs text-kanade-cream/90
                         hover:text-kanade-lavender hover:border-kanade-lavender/40 transition-colors duration-200"
            >
              {t('プロフィールを見る', 'View profile')}
              <ArrowRight size={12} aria-hidden="true" />
            </Link>
            <span className="text-kanade-sand/30 text-xs">
              {t('クリックして戻る', 'Click to flip back')}
            </span>
          </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const ALL_ROLES: MemberRole[] = ['Representative', 'SubRepresentative', 'Performer', 'Housing', 'MC', 'Manager', 'Staff', 'Streamer']

const MEMBERS_SEO = membersSeo(SITE_URL)

export default function Members() {
  useSEO(MEMBERS_SEO)
  const [activeRole, setActiveRole] = useState<MemberRole | 'all' | 'leadership'>('all')
  const { t } = useLang()
  const { ref: filtersRef, inView: filtersInView } = useInView()

  const roleFilters: { label: string; value: MemberRole | 'all' | 'leadership' }[] = [
    { label: t('すべて',         'All'),         value: 'all' },
    { label: t('リーダーシップ', 'Leadership'),  value: 'leadership' },
    { label: t('楽器演奏',       'Performers'),  value: 'Performer' },
    { label: t('ハウジング',     'Housing'),     value: 'Housing' },
    { label: 'MC',                               value: 'MC' },
    { label: t('マネージャー',   'Managers'),    value: 'Manager' },
    { label: t('スタッフ',       'Staff'),       value: 'Staff' },
    { label: t('ストリーマー',   'Streamers'),   value: 'Streamer' },
  ]

  const roleLabels = useRoleLabels()

  const roleCounts = useMemo(() =>
    ALL_ROLES.reduce<Record<MemberRole, number>>(
      (acc, role) => ({ ...acc, [role]: members.filter(m => m.roles.includes(role)).length }),
      {} as Record<MemberRole, number>
    ), [])

  const filtered = activeRole === 'all'
    ? members
    : activeRole === 'leadership'
      ? members.filter(m => m.roles.includes('Representative') || m.roles.includes('SubRepresentative'))
      : members.filter(m => m.roles.includes(activeRole))

  return (
    <>
      <PageHeader />

      <div className="max-w-6xl mx-auto px-6 pb-24">
        {/* Role filters */}
        <div
          ref={filtersRef}
          className={`flex flex-wrap items-center justify-center gap-2 mb-12 reveal-fade${filtersInView ? ' is-visible' : ''}`}
        >
          {roleFilters.map(({ label, value }) => (
            <FilterButton
              key={value}
              value={value}
              label={label}
              isActive={activeRole === value}
              onClick={v => setActiveRole(v as MemberRole | 'all' | 'leadership')}
              count={
                value === 'all' ? undefined
                : value === 'leadership' ? members.filter(m => m.roles.includes('Representative') || m.roles.includes('SubRepresentative')).length
                : roleCounts[value as MemberRole]
              }
            />
          ))}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filtered.map((member, i) => (
            <MemberCard key={member.id} member={member} roleLabels={roleLabels} index={i} />
          ))}
        </div>

        {/* Role legend */}
        <div className="flex flex-wrap justify-center gap-4 mt-12 pt-8 border-t border-white/5">
          {ALL_ROLES.map(role => (
            <div key={role} className="flex items-center gap-2">
              <RoleBadge role={role} label={roleLabels[role]} />
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
