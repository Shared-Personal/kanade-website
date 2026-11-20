// Cloudflare Pages Function: forwards every /api/* request to the kanade-api worker.
// Pages _redirects cannot proxy to another domain, so this replaces that rule.
// public/_routes.json limits Functions to /api/*, so every other page stays static.

import { proxyToWorker, type ServiceBinding } from '../../src/edge/apiProxy'

interface Env {
  /** Service binding to the kanade-api worker (Pages → Settings → Bindings). Optional until added. */
  API?: ServiceBinding
}

export const onRequest = ({ request, env }: { request: Request; env: Env }): Promise<Response> =>
  proxyToWorker(request, env.API)
