import { describe, it, expect } from 'vitest'
import { renderHeadTags, injectSeo, serializeJsonLd, escapeHtml } from '../renderHead'
import type { PageSeo } from '../types'

const seo: PageSeo = {
  path: '/events',
  url: 'https://example.test/events',
  title: 'Tom & Jerry "Live" | KANADE',
  description: 'desc <b>',
  image: 'https://example.test/og/default.jpg',
  imageAlt: 'alt',
  type: 'website',
  jsonLd: [{ '@type': 'Thing', name: 'evil </script><script>alert(1)</script>' }],
}

describe('escapeHtml', () => {
  it('escapes the five HTML-significant characters', () => {
    expect(escapeHtml(`&<>"'`)).toBe('&amp;&lt;&gt;&quot;&#39;')
  })
})

describe('serializeJsonLd', () => {
  it('cannot close its script tag and still parses back to the same data', () => {
    const out = serializeJsonLd(seo.jsonLd[0])
    expect(out).not.toContain('</script')
    expect(JSON.parse(out)).toEqual(seo.jsonLd[0])
  })
})

describe('renderHeadTags', () => {
  const html = renderHeadTags(seo)

  it('renders an escaped title, canonical and og:url', () => {
    expect(html).toContain('<title>Tom &amp; Jerry &quot;Live&quot; | KANADE</title>')
    expect(html).toContain('<link rel="canonical" href="https://example.test/events" />')
    expect(html).toContain('<meta property="og:url" content="https://example.test/events" />')
    expect(html).toContain('<meta name="robots" content="index, follow" />')
    expect(html).toContain('<meta name="description" content="desc &lt;b&gt;" />')
  })

  it('renders one JSON-LD script per entry with the data-seo-jsonld marker', () => {
    expect(html.match(/<script type="application\/ld\+json" data-seo-jsonld>/g)).toHaveLength(1)
    expect(html.match(/<\/script>/g)).toHaveLength(1)
  })

  it('omits canonical and og:url and sets noindex for noindex pages', () => {
    const out = renderHeadTags({ ...seo, noindex: true })
    expect(out).not.toContain('rel="canonical"')
    expect(out).not.toContain('og:url')
    expect(out).toContain('<meta name="robots" content="noindex, nofollow" />')
  })
})

describe('injectSeo', () => {
  const template = '<head>\n    <!-- seo:start -->\n    <title>old</title>\n    <!-- seo:end -->\n</head>'

  it('replaces the marked block and keeps the markers', () => {
    const out = injectSeo(template, seo)
    expect(out).not.toContain('<title>old</title>')
    expect(out).toContain('<!-- seo:start -->')
    expect(out).toContain('<!-- seo:end -->')
    expect(injectSeo(out, seo)).toBe(out)
  })

  it('does not treat $ in content as a replacement pattern', () => {
    expect(injectSeo(template, { ...seo, title: "$& $' $1" })).toContain("<title>$&amp; $&#39; $1</title>")
  })

  it('throws when the markers are missing', () => {
    expect(() => injectSeo('<head></head>', seo)).toThrow(/seo:start/)
  })
})
