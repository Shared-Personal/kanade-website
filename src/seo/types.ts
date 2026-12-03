/** Everything the <head> needs for one route. Built by src/seo/pages.ts. */
export interface PageSeo {
  /** Route path, e.g. '/events' */
  path: string
  /** Absolute canonical URL */
  url: string
  title: string
  description: string
  /** Absolute share image URL */
  image: string
  imageAlt: string
  type: 'website' | 'article' | 'profile'
  noindex?: boolean
  jsonLd: object[]
}
