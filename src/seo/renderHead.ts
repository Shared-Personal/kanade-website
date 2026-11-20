import { SITE_NAME, TWITTER_HANDLE } from './constants'
import type { PageSeo } from './types'

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, c => HTML_ESCAPES[c])
}

/** JSON for an inline <script>: <, > and & become \u escapes so the data can never close the tag. */
export function serializeJsonLd(data: object): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
}

export interface MetaTag {
  attr: 'name' | 'property'
  key: string
  content: string
}

/** Meta tags for a page; shared by the build-time renderer and the runtime useSEO hook. */
export function metaTags(seo: PageSeo): MetaTag[] {
  const tags: MetaTag[] = [
    { attr: 'name', key: 'description', content: seo.description },
    { attr: 'name', key: 'robots', content: seo.noindex ? 'noindex, nofollow' : 'index, follow' },
    { attr: 'property', key: 'og:type', content: seo.type },
    { attr: 'property', key: 'og:site_name', content: SITE_NAME },
    { attr: 'property', key: 'og:locale', content: 'ja_JP' },
    { attr: 'property', key: 'og:locale:alternate', content: 'en_US' },
    { attr: 'property', key: 'og:title', content: seo.title },
    { attr: 'property', key: 'og:description', content: seo.description },
    { attr: 'property', key: 'og:image', content: seo.image },
    { attr: 'property', key: 'og:image:alt', content: seo.imageAlt },
    { attr: 'name', key: 'twitter:card', content: 'summary_large_image' },
    { attr: 'name', key: 'twitter:site', content: TWITTER_HANDLE },
    { attr: 'name', key: 'twitter:title', content: seo.title },
    { attr: 'name', key: 'twitter:description', content: seo.description },
    { attr: 'name', key: 'twitter:image', content: seo.image },
    { attr: 'name', key: 'twitter:image:alt', content: seo.imageAlt },
  ]
  if (!seo.noindex) tags.push({ attr: 'property', key: 'og:url', content: seo.url })
  return tags
}

export function renderHeadTags(seo: PageSeo): string {
  const lines = [
    `<title>${escapeHtml(seo.title)}</title>`,
    ...metaTags(seo).map(t => `<meta ${t.attr}="${t.key}" content="${escapeHtml(t.content)}" />`),
  ]
  if (!seo.noindex) lines.push(`<link rel="canonical" href="${escapeHtml(seo.url)}" />`)
  for (const data of seo.jsonLd) {
    lines.push(`<script type="application/ld+json" data-seo-jsonld>${serializeJsonLd(data)}</script>`)
  }
  return lines.join('\n    ')
}

const SEO_BLOCK = /<!-- seo:start -->[\s\S]*?<!-- seo:end -->/

/** Replaces the <!-- seo:start --> … <!-- seo:end --> block in index.html with tags for `seo`. */
export function injectSeo(html: string, seo: PageSeo): string {
  if (!SEO_BLOCK.test(html)) {
    throw new Error('[seo] index.html is missing the <!-- seo:start --> … <!-- seo:end --> block')
  }
  return html.replace(SEO_BLOCK, () => `<!-- seo:start -->\n    ${renderHeadTags(seo)}\n    <!-- seo:end -->`)
}
