import { useEffect } from 'react'
import { metaTags } from '../seo/renderHead'
import type { PageSeo } from '../seo/types'

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setCanonical(url: string | null) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (url === null) {
    link?.remove()
    return
  }
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }
  link.href = url
}

/**
 * Applies a page's SEO tags to document.head after client-side navigation.
 * Build-time HTML (vite.config.ts) renders the same PageSeo, so first load already matches.
 * Pass a stable (module-level or memoized) object; pass null to leave the head untouched.
 */
export function useSEO(seo: PageSeo | null) {
  useEffect(() => {
    if (!seo) return
    document.title = seo.title
    for (const tag of metaTags(seo)) upsertMeta(tag.attr, tag.key, tag.content)
    if (seo.noindex) document.head.querySelector('meta[property="og:url"]')?.remove()
    setCanonical(seo.noindex ? null : seo.url)

    document.head.querySelectorAll('script[data-seo-jsonld]').forEach(el => el.remove())
    for (const data of seo.jsonLd) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.setAttribute('data-seo-jsonld', '')
      script.textContent = JSON.stringify(data)
      document.head.appendChild(script)
    }
  }, [seo])
}
