export { TWITTER_URL } from '../seo/constants'
export const CONTACT_EMAIL = 'kanade.ff14@gmail.com'
export const SITE_URL      = (import.meta.env.VITE_SITE_URL || 'https://ff14-kanade.jp').replace(/\/$/, '')
export const BASE_URL      = import.meta.env.BASE_URL
export const API_URL       = import.meta.env.VITE_API_URL ?? '/api'
