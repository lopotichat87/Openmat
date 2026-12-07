import { useEffect } from 'react'
import { DEFAULT_DESCRIPTION, SITE_NAME, fullTitle, type PageSeo } from './seo-content'

/**
 * Applique les balises SEO d'une page dans le navigateur : titre, description,
 * URL canonique, Open Graph, Twitter et données structurées (JSON-LD).
 * Les textes viennent de `seo-content.ts`, déjà écrits dans le HTML au build
 * pour Google et les aperçus de liens ; ce hook les tient à jour en navigation.
 */

export { DEFAULT_DESCRIPTION, SITE_NAME }

/** Adresse publique du site (fixée au build), sinon l'adresse courante. */
export const siteUrl = () => (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')

const INDEX = 'index, follow, max-image-preview:large, max-snippet:-1'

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

export function useSeo({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  image,
  imageAlt,
  noindex,
  type = 'website',
  jsonLd,
}: PageSeo) {
  const ld = jsonLd ? JSON.stringify(jsonLd) : ''
  useEffect(() => {
    const full = fullTitle(title)
    const url = siteUrl() + (path ?? window.location.pathname)
    const img = image ?? `${siteUrl()}/og.png`
    document.title = full
    setMeta('name', 'description', description)
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : INDEX)
    setLink('canonical', url)
    setMeta('property', 'og:title', full)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:type', type)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:image', img)
    setMeta('property', 'og:image:alt', imageAlt ?? full)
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
  }, [title, description, path, image, imageAlt, noindex, type, ld])
}
