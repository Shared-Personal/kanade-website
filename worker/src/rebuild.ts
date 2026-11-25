import type { Env } from './types'

const WRITE_METHODS = new Set(['POST', 'PATCH', 'DELETE'])

/** True for requests that create, edit or delete an event (bot and admin routes). */
export function isEventWrite(method: string, path: string): boolean {
  return WRITE_METHODS.has(method) && (path === '/api/events' || path.startsWith('/api/events/'))
}

/**
 * Asks Cloudflare Pages to rebuild the site so the change gets a prerendered page.
 * Never throws: the event write has already succeeded, and a missed rebuild only
 * delays the preview until the next one. The hook URL is a credential, so errors
 * are logged without it.
 */
export async function triggerSiteRebuild(env: Env, fetchImpl: typeof fetch = fetch): Promise<void> {
  const hook = env.PAGES_DEPLOY_HOOK
  if (!hook) return
  try {
    const res = await fetchImpl(hook, { method: 'POST' })
    if (!res.ok) console.error(`[rebuild] Pages deploy hook returned ${res.status}`)
  } catch (err) {
    // Only the error's name: a fetch error message can quote the URL, which is the secret.
    console.error('[rebuild] Pages deploy hook request failed:', err instanceof Error ? err.name : 'unknown error')
  }
}
