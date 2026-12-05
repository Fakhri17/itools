export interface PageSeo {
  title: string
  description: string
  path: string
  noindex?: boolean
  jsonLd?: Record<string, unknown> | null
}

const SITE_NAME = 'itools'
const JSON_LD_ID = 'page-jsonld'
const OG_IMAGE_PATH = '/og-image.png'
const OG_IMAGE_ALT = 'itools — Free Online Tools in Your Browser'

export function getSiteUrl(): string {
  const configured = import.meta.env.VITE_SITE_URL
  const base = typeof configured === 'string' && configured ? configured : window.location.origin
  return base.replace(/\/+$/, '')
}

export function toAbsoluteUrl(path: string): string {
  return `${getSiteUrl()}${path.startsWith('/') ? path : `/${path}`}`
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, key)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

function setJsonLd(data: Record<string, unknown> | null | undefined): void {
  const existing = document.getElementById(JSON_LD_ID)
  if (!data) {
    existing?.remove()
    return
  }
  const script = existing ?? document.createElement('script')
  script.id = JSON_LD_ID
  script.setAttribute('type', 'application/ld+json')
  script.textContent = JSON.stringify(data)
  if (!existing) {
    document.head.appendChild(script)
  }
}

export function applyPageSeo(seo: PageSeo): void {
  const url = toAbsoluteUrl(seo.path)
  const ogImageUrl = toAbsoluteUrl(OG_IMAGE_PATH)

  document.title = seo.title
  upsertMeta('name', 'description', seo.description)
  upsertMeta('name', 'robots', seo.noindex ? 'noindex, follow' : 'index, follow')
  upsertCanonical(url)

  upsertMeta('property', 'og:site_name', SITE_NAME)
  upsertMeta('property', 'og:type', 'website')
  upsertMeta('property', 'og:locale', 'en_US')
  upsertMeta('property', 'og:title', seo.title)
  upsertMeta('property', 'og:description', seo.description)
  upsertMeta('property', 'og:url', url)
  upsertMeta('property', 'og:image', ogImageUrl)
  upsertMeta('property', 'og:image:width', '1200')
  upsertMeta('property', 'og:image:height', '630')
  upsertMeta('property', 'og:image:alt', OG_IMAGE_ALT)

  upsertMeta('name', 'twitter:card', 'summary_large_image')
  upsertMeta('name', 'twitter:title', seo.title)
  upsertMeta('name', 'twitter:description', seo.description)
  upsertMeta('name', 'twitter:image', ogImageUrl)

  setJsonLd(seo.jsonLd)
}
