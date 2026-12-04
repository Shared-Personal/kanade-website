/** Workers Rate Limiting binding (configured in wrangler.toml). */
export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>
}

export interface Env {
  DB: D1Database
  MEDIA: R2Bucket
  /** The Discord bot's key: bot routes only. */
  BOT_API_KEY: string
  /** The Admin UI's key: /api/auth-check and PATCH /api/events/:slug only. */
  ADMIN_API_KEY?: string
  CORS_ORIGIN: string
  /**
   * Comma-separated hostnames a Turnstile token must have been issued on, e.g.
   * "ff14-kanade.jp". Empty or unset skips the check (local dev with test keys).
   */
  TURNSTILE_HOSTNAMES?: string
  /** Optional so local dev and tests work without the binding. */
  AUTH_LIMITER?: RateLimiter
  /** Private Discord channel webhook for contact messages. Optional secret. */
  CONTACT_DISCORD_WEBHOOK?: string
  /** Resend "Sending access" key for contact emails. Optional secret. */
  RESEND_API_KEY?: string
  /** Turnstile secret for the Contact form (`npx wrangler secret put TURNSTILE_SECRET_KEY`). */
  TURNSTILE_SECRET_KEY: string
  /** Per-IP limit on contact form sends. Optional like AUTH_LIMITER. */
  CONTACT_LIMITER?: RateLimiter
  /**
   * Cloudflare Pages deploy hook URL (`npx wrangler secret put PAGES_DEPLOY_HOOK`).
   * POSTed after every event change so the site prerenders it. Optional: unset means no rebuilds.
   * The URL itself is the credential, so it must never be logged.
   */
  PAGES_DEPLOY_HOOK?: string
}

/** Raw row as stored in D1 — all JSON arrays are serialized strings */
export interface D1Event {
  id: number
  slug: string
  source: 'bot' | 'static'
  title: string
  date: string
  time: string
  end_time: string | null
  venue: string
  world: string
  description: string
  full_description: string | null
  ticket_link: string | null
  twitter_link: string | null
  stream_link: string | null
  banner_image: string | null
  banner_position: string | null
  poster_image: string | null
  member_ids: string | null    // JSON: "[1,2,3]"
  tags: string | null          // JSON: '["Live","Concert"]'
  screenshots: string | null   // JSON: '[{"src":"...","caption":"..."}]'
  discord_event_id: number | null
  discord_event_ref: string | null
  created_at: string
  updated_at: string
}

/** Shape returned to clients — mirrors the website's Event interface */
export interface EventResponse {
  id: number
  slug: string
  source: string
  title: string
  date: string
  time: string
  endTime?: string
  venue: string
  world: string
  description: string
  fullDescription?: string
  ticketLink?: string
  twitterLink?: string
  streamLink?: string
  bannerImage?: string
  bannerPosition?: string
  posterImage?: string
  memberIds?: number[]
  tags: string[]
  screenshots?: Array<{ src: string; caption?: string }>
}

/** Payload the Discord bot POSTs when creating an event */
export interface BotEventPayload {
  title: string
  event_start: string         // ISO 8601 with timezone, e.g. "2026-07-04T12:00:00+09:00"
  event_end: string
  location?: string           // e.g. "Goblet 1-1 — Mana — Titan"
  tweet_url?: string
  description?: string
  poster_image?: string       // URL returned by POST /api/media
  banner_image?: string       // create only: a later bot PATCH never touches it
  full_description?: string   // create only: the announcement post's full text
  discord_event_ref?: string  // Discord scheduled event ID as a string of digits
  discord_event_id?: number   // legacy, ignored
}

/** Payload the Discord bot PATCHes to /api/events/by-discord/:ref — all optional */
export interface BotEventPatch {
  title?: string
  event_start?: string
  event_end?: string
  location?: string
  description?: string
  poster_image?: string
}

/** Admin PATCH payload — all fields are optional */
export interface EnrichPayload {
  fullDescription?: string
  ticketLink?: string
  twitterLink?: string
  streamLink?: string
  bannerImage?: string
  bannerPosition?: string
  posterImage?: string
  memberIds?: number[]
  tags?: string[]
  screenshots?: Array<{ src: string; caption?: string }>
  world?: string
  venue?: string
  description?: string
}
