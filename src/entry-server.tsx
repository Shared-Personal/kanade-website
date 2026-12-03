// Build-time renderer: the kanade-seo Vite plugin loads this to write each page's
// HTML into dist/, so crawlers that don't run JavaScript still see the content.
// Never imported by the browser bundle.
import { StrictMode } from 'react'
// The web-streams build: works in Node 18+ and needs no Node types.
import { renderToReadableStream } from 'react-dom/server.browser'
import { StaticRouter } from 'react-router-dom'
import { LanguageProvider } from './context/LanguageContext'
import { AppRoutes } from './App'
import { initialDataScript, setInitialData, type InitialData } from './data/initialData'

export interface RenderedPage {
  /** Goes inside <div id="root">. */
  html: string
  /** Goes after the root element: the data the browser hydrates with. */
  dataScript: string
}

/** Renders `url` once every lazy page has loaded; rejects on any render error. */
export async function render(url: string, data: InitialData): Promise<RenderedPage> {
  setInitialData(data)
  let renderError: unknown = null
  const stream = await renderToReadableStream(
    <StrictMode>
      <LanguageProvider>
        <StaticRouter location={url}>
          <AppRoutes />
        </StaticRouter>
      </LanguageProvider>
    </StrictMode>,
    // React would otherwise ship a client-rendered fallback for the broken part.
    { onError: err => { renderError ??= err } },
  )
  await stream.allReady
  const html = await new Response(stream).text()
  if (renderError) throw renderError
  return { html, dataScript: initialDataScript(data) }
}
