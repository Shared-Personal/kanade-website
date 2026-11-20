export { TWITTER_URL } from '../seo/constants'
export const CONTACT_EMAIL = 'contact@ff14-kanade.jp'
export const SITE_URL      = (import.meta.env.VITE_SITE_URL || 'https://ff14-kanade.jp').replace(/\/$/, '')
export const BASE_URL      = import.meta.env.BASE_URL
export const API_URL       = import.meta.env.VITE_API_URL ?? '/api'

/**
 * Public Turnstile site key for the Contact form (Cloudflare → Turnstile).
 * Set VITE_TURNSTILE_SITE_KEY in the Pages project's environment variables.
 * In dev it falls back to Cloudflare's always-pass test key; pair it with the
 * test secret 1x0000000000000000000000000000000AA in worker/.dev.vars.
 */
export const TURNSTILE_SITE_KEY: string =
  import.meta.env.VITE_TURNSTILE_SITE_KEY ?? (import.meta.env.DEV ? '1x00000000000000000000AA' : '')
