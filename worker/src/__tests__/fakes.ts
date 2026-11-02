import { vi } from 'vitest'
import type { Env } from '../types'

export interface FakeDbCall { sql: string; args: unknown[] }

/**
 * Minimal D1 stand-in. `rows` is returned, in order, by successive `.first()`
 * calls; every prepared statement is recorded in `calls`.
 */
export function fakeDb(rows: Array<Record<string, unknown> | null> = []) {
  const calls: FakeDbCall[] = []
  const queue = [...rows]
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
          return queue.length ? queue.shift() ?? null : null
        },
        async run() {
          calls.push({ sql, args: statement.args })
          return { meta: { last_row_id: 1 } }
        },
        async all() {
          calls.push({ sql, args: statement.args })
          return { results: [] }
        },
      }
      return statement
    },
  }
  return db
}

export function fakeR2() {
  return {
    put: vi.fn(async () => ({})),
    get: vi.fn(async () => null as unknown),
    delete: vi.fn(async () => undefined),
  }
}

export function fakeEnv(db = fakeDb(), media = fakeR2()) {
  const env = {
    DB: db,
    MEDIA: media,
    BOT_API_KEY: 'test-secret',
    CORS_ORIGIN: 'https://example.com',
  } as unknown as Env
  return { env, db, media }
}

export const API_ORIGIN = 'https://api.example.com'

export function authedRequest(path: string, init: RequestInit = {}): Request {
  const headers = new Headers(init.headers)
  headers.set('X-API-Key', 'test-secret')
  return new Request(`${API_ORIGIN}${path}`, { ...init, headers })
}
