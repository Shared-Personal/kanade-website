import { useState, useEffect } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import MusicPlayer from './MusicPlayer'
import { useLang } from '../context/LanguageContext'
import { useNavItems, type NavItem } from '../hooks/useNavItems'
import { useAudioPlayer } from '../hooks/useAudioPlayer'
import { tracks } from '../data/tracks'
import { fetchPriority } from '../utils/fetchPriority'

const SCROLL_THRESHOLD_PX = 40

function NavLinks({ navItems, onNavigate }: { navItems: NavItem[]; onNavigate?: () => void }) {
  return (
    <>
      {navItems.map(({ label, to }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={to === '/'}
            className={({ isActive }) => `nav-link${onNavigate ? ' text-base' : ''} ${isActive ? 'active' : ''}`}
            onClick={onNavigate}
          >
            {label}
          </NavLink>
        </li>
      ))}
    </>
  )
}

function LanguageToggle({ lang, onToggle, className = '' }: { lang: string; onToggle: () => void; className?: string }) {
  return (
    <button
      onClick={onToggle}
      className={`glass rounded-full border border-white/10 text-xs tracking-widest
                 text-kanade-sand/75 hover:text-kanade-blush hover:border-kanade-blush/30
                 transition-all duration-200 font-sans select-none ${className}`}
      aria-label="言語切り替え / Toggle language"
    >
      {lang === 'ja' ? 'EN' : 'JP'}
    </button>
  )
}

export default function Navbar() {
  const [scrolled,  setScrolled]  = useState(false)
  const [menuOpen,  setMenuOpen]  = useState(false)
  const { lang, toggle, t } = useLang()
  const navItems = useNavItems()
  // audioRef stays here (attached to the single <audio>); MusicPlayer gets only state + handlers.
  const { audioRef, ...player } = useAudioPlayer(tracks)
  const { skipNext } = player

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLL_THRESHOLD_PX)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? 'glass-strong shadow-lg shadow-black/20' : 'bg-transparent'
      }`}
    >
      {/* Single audio element shared by the desktop and mobile player controls. */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={audioRef} onEnded={skipNext} loop={tracks.length === 1} />

      <nav className="max-w-7xl mx-auto px-6 py-3 flex items-center">
        {/* Left — logo + wordmark */}
        <Link
          to="/"
          className="flex items-center gap-3 min-w-0 hover:opacity-80 transition-opacity"
          onClick={() => setMenuOpen(false)}
        >
          <img
            src={`${import.meta.env.BASE_URL}logos/logo.png`}
            alt="KANADE logo"
            width={36}
            height={36}
            decoding="async"
            {...fetchPriority('high')}
            className="w-9 h-9 rounded-full object-cover shrink-0"
            onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
          />
          <img
            src={`${import.meta.env.BASE_URL}logos/titlelogo.png`}
            alt="KANADE"
            width={180}
            height={40}
            decoding="async"
            {...fetchPriority('high')}
            className="h-10 w-auto max-w-[60vw] object-contain"
          />
        </Link>

        {/* Center — desktop nav links */}
        <ul className="hidden md:flex items-center justify-center gap-6 flex-1">
          <NavLinks navItems={navItems} />
        </ul>

        {/* Right — language toggle + music player */}
        <div className="hidden md:flex items-center gap-3 flex-shrink-0">
          <LanguageToggle lang={lang} onToggle={toggle} className="px-3 py-1.5" />
          <div className="glass rounded-full px-3 py-1.5 border border-white/5">
            <MusicPlayer player={player} />
          </div>
        </div>

        {/* Mobile: hamburger */}
        <div className="md:hidden ml-auto">
          <button
            className="text-kanade-sand/80 hover:text-kanade-blush transition-colors"
            onClick={() => setMenuOpen(v => !v)}
            aria-label={t('メニューを開く', 'Toggle menu')}
          aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      <div
        className={`md:hidden glass-strong transition-all duration-300 overflow-hidden ${
          menuOpen ? 'max-h-96 py-4' : 'max-h-0'
        }`}
      >
        <ul className="flex flex-col items-center gap-5 pb-4">
          <NavLinks navItems={navItems} onNavigate={() => setMenuOpen(false)} />
        </ul>

        {/* Language toggle + music player in mobile menu */}
        <div className="flex justify-center items-center gap-4 pb-2">
          <LanguageToggle lang={lang} onToggle={toggle} className="px-4 py-2" />
          <div className="glass rounded-full px-4 py-2 border border-white/5">
            <MusicPlayer player={player} />
          </div>
        </div>
      </div>
    </header>
  )
}
