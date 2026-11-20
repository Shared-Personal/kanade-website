import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

interface TurnstileOptions {
  sitekey: string
  theme: 'light' | 'dark' | 'auto'
  callback: (token: string) => void
  'expired-callback': () => void
  'error-callback': () => void
}

interface TurnstileApi {
  render(container: HTMLElement, options: TurnstileOptions): string
  reset(widgetId: string): void
  remove(widgetId: string): void
}

declare global {
  interface Window { turnstile?: TurnstileApi }
}

let scriptPromise: Promise<TurnstileApi> | null = null

/** Loads Cloudflare's script once per page; later calls reuse it. */
function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile missing')))
    script.onerror = () => {
      scriptPromise = null
      script.remove()
      reject(new Error('Turnstile script failed to load'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

export interface TurnstileHandle {
  /** Gets a fresh token. Tokens are single-use, so call this after every send attempt. */
  reset(): void
}

interface TurnstileProps {
  siteKey: string
  onToken: (token: string) => void
  /** The token timed out or the widget failed; the page should drop its token. */
  onClear: () => void
}

/** Cloudflare Turnstile bot check, rendered explicitly and removed on unmount. */
export const Turnstile = forwardRef<TurnstileHandle, TurnstileProps>(
  function Turnstile({ siteKey, onToken, onClear }, ref) {
    const containerRef = useRef<HTMLDivElement>(null)
    const widgetId = useRef<string | null>(null)
    // Keep the latest callbacks without re-rendering the widget when they change.
    const callbacks = useRef({ onToken, onClear })
    useEffect(() => {
      callbacks.current = { onToken, onClear }
    })

    useImperativeHandle(ref, () => ({
      reset() {
        if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current)
      },
    }), [])

    useEffect(() => {
      let cancelled = false
      loadTurnstile()
        .then(api => {
          if (cancelled || !containerRef.current) return
          widgetId.current = api.render(containerRef.current, {
            sitekey: siteKey,
            theme: 'dark',
            callback: token => callbacks.current.onToken(token),
            'expired-callback': () => callbacks.current.onClear(),
            'error-callback': () => callbacks.current.onClear(),
          })
        })
        .catch(() => {
          if (!cancelled) callbacks.current.onClear()
        })
      return () => {
        cancelled = true
        if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current)
        widgetId.current = null
      }
    }, [siteKey])

    return <div ref={containerRef} className="min-h-[65px]" />
  },
)
