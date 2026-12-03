import { createServer, defineConfig, loadEnv, type Plugin } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { events } from './src/data/events'
import { homeSeo } from './src/seo/pages'
import { injectSeo } from './src/seo/renderHead'
import { prerenderTargets, renderRobots, renderSitemap } from './src/seo/routes'
import type { Event } from './src/data/events/types'
import { WORKER_ORIGIN } from './src/edge/apiProxy'
import { loadBuildEvents } from './src/seo/buildEvents'

const DEFAULT_SITE_URL = 'https://ff14-kanade.jp'

const ROOT_ELEMENT = '<div id="root"></div>'

/**
 * Pages left for the browser to render. admin is private. 404.html is served for
 * any unknown URL, and some of those (/events/<unknown>) render a different page
 * in the browser than the build would, which breaks hydration.
 */
const UNRENDERED_FILES = new Set(['admin.html', '404.html'])

/** Read straight from the worker; the site's own /api proxy may not be deployed yet. */
const REMOTE_EVENTS_URL = `${WORKER_ORIGIN}/api/events`

/**
 * Writes one HTML file per known route (static pages, static events, and the
 * worker's events) with route-specific <head> tags
 * (title, description, canonical, OG/Twitter, JSON-LD), plus sitemap.xml and robots.txt.
 * Each page's content is rendered into the HTML at build time (src/entry-server.tsx)
 * and hydrated by the React app in the browser.
 */
function seoPlugin(siteUrl: string): Plugin {
  let outDir = 'dist'
  let isBuild = false
  let buildFailed = false
  let buildEvents: readonly Event[] = events
  return {
    name: 'kanade-seo',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
      isBuild = config.command === 'build'
    },
    async buildStart() {
      // Dev server: static events are enough, and no network call on every restart.
      if (!isBuild) return
      buildEvents = await loadBuildEvents(events, REMOTE_EVENTS_URL, message => this.warn(`[seo] ${message}`))
    },
    buildEnd(error) {
      buildFailed = Boolean(error)
    },
    transformIndexHtml: {
      order: 'pre',
      handler: html => injectSeo(html, homeSeo(siteUrl)),
    },
    generateBundle() {
      const targets = prerenderTargets(siteUrl, buildEvents)
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: renderSitemap(targets) })
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: renderRobots(siteUrl) })
    },
    async closeBundle() {
      // Skip after a failed build so a missing dist/index.html can't mask the real error.
      if (!isBuild || buildFailed) return
      const template = await readFile(resolve(outDir, 'index.html'), 'utf8')
      if (!template.includes(ROOT_ELEMENT)) throw new Error(`[seo] ${ROOT_ELEMENT} not found in dist/index.html`)

      const staticSlugs = new Set(events.map(e => e.slug))
      const data = {
        renderedAt: Date.now(),
        remoteEvents: buildEvents.filter(e => !staticSlugs.has(e.slug)),
      }
      // Loads the app through Vite's SSR pipeline; any render error fails the build.
      const server = await createServer({
        server: { middlewareMode: true, ws: false },
        appType: 'custom',
        logLevel: 'error',
      })
      try {
        const { render } = (await server.ssrLoadModule('/src/entry-server.tsx')) as typeof import('./src/entry-server')
        for (const { file, seo } of prerenderTargets(siteUrl, buildEvents)) {
          let html = file === 'index.html' ? template : injectSeo(template, seo)
          if (!UNRENDERED_FILES.has(file)) {
            const page = await render(seo.path, data)
            html = html.replace(ROOT_ELEMENT, () => `<div id="root">${page.html}</div>${page.dataScript}`)
          }
          const dest = resolve(outDir, file)
          await mkdir(dirname(dest), { recursive: true })
          await writeFile(dest, html)
        }
      } finally {
        await server.close()
      }
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const siteUrl = (env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/$/, '')
  return {
    plugins: [react(), seoPlugin(siteUrl)],
    base: '/',
  }
})
