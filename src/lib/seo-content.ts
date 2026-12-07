/**
 * Textes SEO de chaque page (titre, description, adresse, données structurées).
 * Module sans React ni navigateur : utilisé par les pages (`useSeo`) ET au build
 * (`scripts/seo-plugin.ts`) pour écrire ces balises directement dans le HTML,
 * ce que lisent Google et les aperçus de liens (WhatsApp, Instagram, iMessage…).
 *
 * Imports relatifs avec extension `.ts` : ce fichier est aussi chargé par Node.
 */
import { DEPARTMENTS, REGIONS } from '../data/geo/france.ts'
import { ATTIRE_LABEL, formatPrice, formatSchedule } from './labels.ts'
import type { Department, OpenMat, Region } from './types.ts'

export const SITE_NAME = 'Openmat'
export const HOME_TITLE = 'Openmat — Les open mats de JJB et grappling en France'
export const DEFAULT_DESCRIPTION =
  'Trouve un open mat de jiu-jitsu brésilien ou de grappling près de chez toi : horaires, mat fee, Gi ou No-Gi, dans les 18 régions et 101 départements de France.'

export interface PageSeo {
  /** Titre court ; « — Openmat » est ajouté. Absent : titre de l'accueil. */
  title?: string
  description?: string
  path?: string
  image?: string
  imageAlt?: string
  noindex?: boolean
  type?: 'website' | 'article'
  jsonLd?: Record<string, unknown> | Record<string, unknown>[]
}

export const fullTitle = (title?: string) => (title ? `${title} — ${SITE_NAME}` : HOME_TITLE)

/** Coupe proprement une description pour Google (~155 caractères). */
export function clip(text: string, max = 158) {
  const t = text.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max - 1)
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s—-]+$/, '') + '…'
}

const ctx = { '@context': 'https://schema.org' }

export const breadcrumb = (site: string, items: [name: string, path: string][]) => ({
  ...ctx,
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site + path })),
})

/* ───────── pages ───────── */

export const homeSeo = (site: string): PageSeo => ({
  path: '/',
  description: DEFAULT_DESCRIPTION,
  jsonLd: [
    {
      ...ctx,
      '@type': 'WebSite',
      '@id': `${site}/#website`,
      name: SITE_NAME,
      alternateName: ['Open Mat', 'Openmat France'],
      url: `${site}/`,
      inLanguage: 'fr-FR',
      description: DEFAULT_DESCRIPTION,
      publisher: { '@id': `${site}/#organization` },
    },
    {
      ...ctx,
      '@type': 'Organization',
      '@id': `${site}/#organization`,
      name: SITE_NAME,
      url: `${site}/`,
      logo: { '@type': 'ImageObject', url: `${site}/logo.png`, width: 512, height: 512 },
      image: `${site}/og.png`,
    },
  ],
})

export const explorerSeo = (): PageSeo => ({
  title: 'Annuaire des open mats de JJB et grappling',
  description:
    'L’annuaire des open mats de jiu-jitsu brésilien, grappling et luta livre en France : horaires, mat fee, Gi ou No-Gi. Filtre par région, jour, tenue et niveau.',
  path: '/open-mats',
})

export const regionsSeo = (site: string): PageSeo => ({
  title: 'Open mats par région et département',
  description:
    'Trouve un open mat de JJB ou de grappling dans ta région : les 18 régions et 101 départements de France, avec les créneaux de chaque club.',
  path: '/regions',
  jsonLd: breadcrumb(site, [
    ['Accueil', '/'],
    ['Régions', '/regions'],
  ]),
})

export const regionPath = (region: Region, department?: Department) =>
  `/regions/${region.slug}${department ? `/${department.slug}` : ''}`

export function regionSeo(site: string, region: Region, department?: Department): PageSeo {
  const path = regionPath(region, department)
  const place = department ? `${department.name} (${department.code})` : region.name
  return {
    title: `Open mats JJB et grappling — ${place}`,
    description: department
      ? `Les open mats de jiu-jitsu brésilien et de grappling dans le département ${department.name} (${department.code}) : clubs, horaires, mat fee, Gi ou No-Gi.`
      : `Les open mats de jiu-jitsu brésilien et de grappling en ${region.name} : clubs, horaires, mat fee, Gi ou No-Gi, département par département.`,
    path,
    jsonLd: breadcrumb(site, [
      ['Accueil', '/'],
      ['Régions', '/regions'],
      [region.name, regionPath(region)],
      ...(department ? [[department.name, path] as [string, string]] : []),
    ]),
  }
}

export const aboutSeo = (): PageSeo => ({
  title: 'Le projet',
  description:
    'Openmat recense les open mats de jiu-jitsu brésilien et de grappling en France, fait par et pour les grapplers. Les clubs publient leurs créneaux gratuitement.',
  path: '/a-propos',
})

export const signupSeo = (): PageSeo => ({
  title: 'Inscrire mon club',
  description:
    'Tu gères un club de JJB ou de grappling ? Crée ton espace gratuit sur Openmat : publie tes open mats et vois qui vient rouler.',
  path: '/club/inscription',
})

const SCHEMA_DAY: Record<string, string> = {
  lundi: 'Monday',
  mardi: 'Tuesday',
  mercredi: 'Wednesday',
  jeudi: 'Thursday',
  vendredi: 'Friday',
  samedi: 'Saturday',
  dimanche: 'Sunday',
}

type MatForSeo = Pick<
  OpenMat,
  'slug' | 'title' | 'club' | 'city' | 'address' | 'postalCode' | 'departmentCode' | 'attire' | 'price' | 'schedules' | 'description'
> &
  Partial<Pick<OpenMat, 'coords' | 'contact'>>

export function openMatSeo(site: string, om: MatForSeo): PageSeo {
  const dept = DEPARTMENTS.find((d) => d.code === om.departmentCode)
  const region = dept && REGIONS.find((r) => r.code === dept.regionCode)
  const path = `/open-mats/${om.slug}`
  const when = om.schedules.map(formatSchedule).join(', ')
  const description = clip(
    `Open mat ${ATTIRE_LABEL[om.attire]} au ${om.club} à ${om.city}` +
      (when ? ` : ${when}` : '') +
      `. Mat fee : ${formatPrice(om.price).toLowerCase()}.` +
      (om.description ? ` ${om.description}` : ''),
  )
  return {
    title: `${om.title} — ${om.club}, ${om.city}`,
    description,
    path,
    jsonLd: [
      {
        ...ctx,
        '@type': 'SportsActivityLocation',
        name: om.club,
        url: site + path,
        description,
        image: `${site}/og.png`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: om.address,
          postalCode: om.postalCode,
          addressLocality: om.city,
          addressRegion: region?.name,
          addressCountry: 'FR',
        },
        ...(om.coords && { geo: { '@type': 'GeoCoordinates', latitude: om.coords.lat, longitude: om.coords.lng } }),
        ...(om.contact?.website && { sameAs: om.contact.website }),
        openingHoursSpecification: om.schedules
          .filter((s) => s.recurrence !== 'once')
          .map((s) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: `https://schema.org/${SCHEMA_DAY[s.day]}`,
            opens: s.start,
            closes: s.end,
          })),
      },
      breadcrumb(site, [
        ['Accueil', '/'],
        ...(region ? [[region.name, regionPath(region)] as [string, string]] : []),
        ...(region && dept ? [[dept.name, regionPath(region, dept)] as [string, string]] : []),
        [om.title, path],
      ]),
    ],
  }
}
