import { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react'

export type Lang = 'ja' | 'en'

interface LanguageContextValue {
  lang: Lang
  toggle: () => void
  t: (ja: string, en: string) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

const STORAGE_KEY = 'kanade-lang'

function getStoredLang(): Lang | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'ja' || stored === 'en') return stored
  } catch { /* localStorage unavailable (private browsing) */ }
  return null
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // Pages are prerendered in Japanese, so the first render is Japanese too, then
  // the stored choice is applied. Not useSyncExternalStore: see useMediaQuery.
  const [lang, setLang] = useState<Lang>('ja')

  useEffect(() => {
    const stored = getStoredLang()
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored) setLang(stored)
  }, [])

  const toggle = useCallback(() => setLang(l => {
    const next = l === 'ja' ? 'en' : 'ja'
    try { localStorage.setItem(STORAGE_KEY, next) } catch { /* intentional */ }
    return next
  }), [])
  const t = useCallback((ja: string, en: string) => (lang === 'ja' ? ja : en), [lang])
  const value = useMemo(() => ({ lang, toggle, t }), [lang, toggle, t])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLang() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLang must be used within LanguageProvider')
  return ctx
}
