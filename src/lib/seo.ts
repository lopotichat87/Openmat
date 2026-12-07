import { useEffect } from 'react'

/**
 * Balises SEO d'une page : titre, description, URL canonique, Open Graph,
 * Twitter et données structurées (JSON-LD). Le site est une application
 * React : Google exécute le JavaScript et lit ces balises.
 */

export const SITE_NAME = 'Openmat'
export const DEFAULT_DESCRIPTION =
  'Tous les open mats de jiu-jitsu brésilien et de grappling en France, Gi et No-Gi, classés par région et par département. Trouve où rouler près de chez toi.'

/** Adresse publique du site (VITE_SITE_URL), sinon l'adresse courante. */
export const siteUrl = () => (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')

interface Seo {
  title?: string
  description?: string
  /** Chemin de la page, ex. « /open-mats ». Par défaut : l'adresse courante. */
  path?: string
  image?: string
  /** Pages privées (admin, espace club) : à ne pas indexer. */
  noindex?: boolean
  type?: 'website' | 'article'
  jsonLd?: Record<string, unknown> | Record<string, unknown>[]
}

function setMeta(attr: 'name' | 'property', key: string, content: string | undefined) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!content) return el?.remove()
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = content
}

function setLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.rel = rel
    document.head.appendChild(el)
  }
  el.href = href
}

export function useSeo({ title, description = DEFAULT_DESCRIPTION, path, image, noindex, type = 'website', jsonLd }: Seo) {
  const ld = jsonLd ? JSON.stringify(jsonLd) : ''
  useEffect(() => {
    const full = title ? `${title} — ${SITE_NAME}` : `${SITE_NAME} — Les open mats de France`
    const url = siteUrl() + (path ?? window.location.pathname)
    const img = image ?? `${siteUrl()}/og.png`
    document.title = full
    setMeta('name', 'description', description)
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large')
    setLink('canonical', url)
    setMeta('property', 'og:site_name', SITE_NAME)
    setMeta('property', 'og:locale', 'fr_FR')
    setMeta('property', 'og:type', type)
    setMeta('property', 'og:title', full)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:image', img)
    setMeta('name', 'twitter:card', 'summary_large_image')
    setMeta('name', 'twitter:title', full)
    setMeta('name', 'twitter:description', description)
    setMeta('name', 'twitter:image', img)

    document.getElementById('seo-jsonld')?.remove()
    if (ld) {
      const s = document.createElement('script')
      s.type = 'application/ld+json'
      s.id = 'seo-jsonld'
      s.textContent = ld
      document.head.appendChild(s)
    }
  }, [title, description, path, image, noindex, type, ld])
}

/** Fil d'Ariane au format schema.org. */
export const breadcrumb = (items: [name: string, path: string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: siteUrl() + path,
  })),
})

/** Pages privées (back-office, espace club) : jamais indexées. */
export function useNoindex() {
  useEffect(() => {
    setMeta('name', 'robots', 'noindex, nofollow')
    return () => setMeta('name', 'robots', 'index, follow, max-image-preview:large')
  }, [])
}
