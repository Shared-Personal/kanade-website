// Forwarding logic for the /api Pages Function (functions/api/[[path]].ts).
// Lives in src/ so it is type-checked and unit-tested with the rest of the app;
// it is never imported by the browser bundle.

/** The part of a Cloudflare service binding (Fetcher) this proxy uses. */
export interface ServiceBinding {
  fetch(request: Request): Promise<Response>
}

/** The kanade-api worker. Requests keep this origin because the worker builds media URLs from it. */
export const WORKER_ORIGIN = 'https://kanade-api.kentarucloudflare-b8zsa.workers.dev'

/** Same request (method, headers, streamed body) re-addressed to the worker, keeping path and query. */
export function toUpstreamRequest(request: Request, origin = WORKER_ORIGIN): Request {
  const { pathname, search } = new URL(request.url)
  return new Request(`${origin}${pathname}${search}`, request)
}

/**
 * Sends the request to the worker and returns its response unchanged.
 * Prefers the service binding: it skips the public internet and keeps the
 * visitor's CF-Connecting-IP, which the worker's auth rate limit is keyed on.
 * Without a binding it falls back to the public worker URL.
 */
export function proxyToWorker(
  request: Request,
  binding?: ServiceBinding,
  publicFetch: typeof fetch = fetch,
): Promise<Response> {
  const upstream = toUpstreamRequest(request)
  return binding ? binding.fetch(upstream) : publicFetch(upstream)
}
