import { vi } from 'vitest'
import type { Env } from '../types'
import { MEDIA_REFERENCE_SQL } from '../mediaLifecycle'

export interface FakeDbCall { sql: string; args: unknown[] }

export interface FakeDbOptions {
  /** URLs some event still uses. Answers the media reference check; everything else is unused. */
  referencedUrls?: string[]
  /** Results for successive `.all()` calls, in order; `[]` once used up. */
  allResults?: Array<Array<Record<string, unknown>>>
  /** Errors thrown by successive `.run()` calls, in order; `null` (or used up) means success. */
  runErrors?: Array<Error | null>
}

/**
 * Minimal D1 stand-in. `rows` is returned, in order, by successive `.first()`
 * calls; every prepared statement is recorded in `calls`. The media reference
 * check is answered from `referencedUrls` instead, so it never consumes `rows`.
 */
export function fakeDb(rows: Array<Record<string, unknown> | null> = [], options: FakeDbOptions = {}) {
  const calls: FakeDbCall[] = []
  const queue = [...rows]
  const referenced = new Set(options.referencedUrls ?? [])
  const allQueue = [...(options.allResults ?? [])]
  const runErrors = [...(options.runErrors ?? [])]
  const db = {
    calls,
    prepare(sql: string) {
      const statement = {
        args: [] as unknown[],
        bind(...args: unknown[]) {
          statement.args = args
          return statement
        },
        async first() {
          calls.push({ sql, args: statement.args })
          if (sql === MEDIA_REFERENCE_SQL) {
            return referenced.has(String(statement.args[0])) ? { used: 1 } : null
          }
          return queue.length ? queue.shift() ?? null : null
        },
        async run() {
          calls.push({ sql, args: statement.args })
          const error = runErrors.shift()
          if (error) throw error
          return { meta: { last_row_id: 1 } }
        },
        async all() {
          calls.push({ sql, args: statement.args })
          return { results: allQueue.shift() ?? [] }
        },
      }
      return statement
    },
  }
  return db
}

/**
 * R2 stand-in. The bucket is empty by default (`get` returns null). With
 * `everyKeyExists`, `get` returns a small JPEG for any key so archiving has
 * something to copy.
 */
export function fakeR2({ everyKeyExists = false } = {}) {
  const storedImage = {
    arrayBuffer: async () => new Uint8Array([0xff, 0xd8, 0xff]).buffer,
    httpMetadata: { contentType: 'image/jpeg' },
  }
  return {
    put: vi.fn(async () => ({})),
    get: vi.fn(async () => (everyKeyExists ? storedImage : null) as unknown),
    delete: vi.fn(async () => undefined),
  }
}

export function fakeEnv(db = fakeDb(), media = fakeR2()) {
  const env = {
    DB: db,
    MEDIA: media,
    BOT_API_KEY: 'test-secret',
    ADMIN_API_KEY: 'admin-secret',
    CORS_ORIGIN: 'https://example.com',
  } as unknown as Env
  return { env, db, media }
}

/** fakeEnv whose R2 bucket holds an image under every key. Use for image clean-up tests. */
export function fakeMediaEnv(db = fakeDb()) {
  return fakeEnv(db, fakeR2({ everyKeyExists: true }))
}

export const API_ORIGIN = 'https://api.example.com'

/** A /media/ URL on this worker for the given UUID-ish id. */
export const ownMediaUrl = (id: string, ext = 'jpg') =>
  `${API_ORIGIN}/media/events/${id}-e89b-12d3-a456-426614174000.${ext}`

/** The R2 key that `ownMediaUrl(id, ext)` points at. */
export const ownMediaKey = (id: string, ext = 'jpg') =>
  `events/${id}-e89b-12d3-a456-426614174000.${ext}`

function requestWithKey(key: string, path: string, init: RequestInit): Request {
  const headers = new Headers(init.headers)
  headers.set('X-API-Key', key)
  return new Request(`${API_ORIGIN}${path}`, { ...init, headers })
}

/** A request carrying the bot's key (fakeEnv's BOT_API_KEY). */
export function authedRequest(path: string, init: RequestInit = {}): Request {
  return requestWithKey('test-secret', path, init)
}

/** A request carrying the Admin UI's key (fakeEnv's ADMIN_API_KEY). */
export function adminRequest(path: string, init: RequestInit = {}): Request {
  return requestWithKey('admin-secret', path, init)
}
