/**
 * Textes SEO de chaque page (titre, description, adresse, données structurées).
 * Module sans React ni navigateur : utilisé par les pages (`useSeo`) ET au build
 * (`scripts/seo-plugin.ts`) pour écrire ces balises directement dans le HTML,
 * ce que lisent Google et les aperçus de liens (WhatsApp, Instagram, iMessage…).
 *
 * Imports relatifs avec extension `.ts` : ce fichier est aussi chargé par Node.
 */
import { citiesOf } from '../data/geo/cities.ts'
import { DEPARTMENTS, REGIONS } from '../data/geo/france.ts'
import { ATTIRE_LABEL, formatPrice, formatSchedule } from './labels.ts'
import type { Department, OpenMat, Region } from './types.ts'

export const SITE_NAME = 'Où Rouler'
export const HOME_TITLE = 'Où Rouler — Open mats de JJB et grappling partout en France'
export const DEFAULT_DESCRIPTION =
  'Où rouler ce week-end ? Les open mats de jiu-jitsu brésilien (JJB), grappling et No-Gi en France : Paris, Lyon, Marseille, Toulouse, Bordeaux, Lille… Horaires, mat fee, Gi ou No-Gi.'

export interface PageSeo {
  /** Titre court ; « — Où Rouler » est ajouté. Absent : titre de l'accueil. */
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
      alternateName: ['Ou Rouler', 'OùRouler', 'Où rouler en JJB'],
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
  title: 'Tous les open mats de JJB et grappling en France',
  description:
    'Où rouler près de chez toi ? L’annuaire des open mats de jiu-jitsu brésilien (JJB), grappling, luta livre et No-Gi en France : horaires, mat fee, Gi ou No-Gi. Filtre par ville, jour et niveau.',
  path: '/open-mats',
})

export const regionsSeo = (site: string): PageSeo => ({
  title: 'Open mats par région, département et ville',
  description:
    'Où rouler dans ta région ? Les open mats de JJB, grappling et No-Gi dans les 18 régions et 101 départements de France, de Paris à Marseille, avec les créneaux de chaque club.',
  path: '/regions',
  jsonLd: breadcrumb(site, [
    ['Accueil', '/'],
    ['Régions', '/regions'],
  ]),
})

export const regionPath = (region: Region, department?: Department) =>
  `/regions/${region.slug}${department ? `/${department.slug}` : ''}`

/** « en Bretagne », « dans les Hauts-de-France », « à La Réunion »… */
const REGION_PREP: Record<string, string> = {
  '32': 'dans les', '44': 'dans le', '52': 'dans les', '04': 'à', '06': 'à',
}
export const inRegion = (r: Region) => `${REGION_PREP[r.code] ?? 'en'} ${r.name}`
export const inPlace = (r: Region, d?: Department) => (d ? `dans le département ${d.name} (${d.code})` : inRegion(r))

/** Villes mises en avant : celles du département, ou la grande ville de chaque département de la région. */
export function placeCities(r: Region, d?: Department) {
  if (d) return citiesOf(d.code)
  return DEPARTMENTS.filter((x) => x.regionCode === r.code).map((x) => citiesOf(x.code)[0]).filter(Boolean)
}

const list = (xs: string[], max = 4) => {
  const ys = xs.slice(0, max)
  return ys.length > 1 ? `${ys.slice(0, -1).join(', ')} et ${ys.at(-1)}` : (ys[0] ?? '')
}

/** Questions fréquentes : affichées sur la page ET envoyées à Google (FAQPage). */
export function placeFaq(r: Region, d?: Department) {
  const where = inPlace(r, d)
  const cities = placeCities(r, d)
  const where2 = cities.length ? `${where}, notamment à ${list(cities)}` : where
  return [
    {
      q: `Où rouler ${d ? `à ${cities[0] ?? d.name}` : inRegion(r)} ?`,
      a: `Où Rouler recense les open mats de jiu-jitsu brésilien (JJB), grappling et No-Gi ${where2}. Chaque fiche donne l’adresse du club, les horaires, le mat fee et la tenue (Gi ou No-Gi). Les créneaux sont publiés par les clubs eux-mêmes.`,
    },
    {
      q: 'Qu’est-ce qu’un open mat ?',
      a: 'Un open mat est un créneau où un club ouvre son tatami aux pratiquants d’autres clubs pour rouler librement (sparring), en JJB, grappling, luta livre ou submission. Pas de cours : on vient, on salue, on roule.',
    },
    {
      q: 'Combien coûte un open mat ?',
      a: 'Beaucoup d’open mats sont gratuits ; d’autres demandent un mat fee de quelques euros. Le prix est indiqué sur chaque fiche.',
    },
    {
      q: 'Gi ou No-Gi ?',
      a: 'Chaque open mat précise la tenue : Gi (avec kimono), No-Gi (sans kimono) ou les deux sur le même créneau.',
    },
    {
      q: `Mon club organise un open mat ${where}, comment l’ajouter ?`,
      a: 'Crée gratuitement l’espace de ton club sur Où Rouler : tu publies tes créneaux en quelques minutes et tu vois qui vient rouler.',
    },
  ]
}

export function regionSeo(site: string, region: Region, department?: Department): PageSeo {
  const path = regionPath(region, department)
  const cities = placeCities(region, department)
  const city = cities[0]
  const title = department
    ? city && city !== department.name
      ? `Open mat ${city} et ${department.name} (${department.code}) : JJB, grappling`
      : `Open mat ${department.name} (${department.code}) : JJB, grappling, No-Gi`
    : `Open mat ${region.name} : JJB, grappling et No-Gi`
  const description = clip(
    `Où rouler ${department ? `à ${list(cities, 3) || department.name}` : inRegion(region)} ? Les open mats de jiu-jitsu brésilien (JJB), grappling et No-Gi ${
      department ? `dans le département ${department.name} (${department.code})` : `à ${list(cities, 4)}`
    } : horaires, mat fee, Gi ou No-Gi, clubs ouverts à tous.`,
  )
  const faq = placeFaq(region, department)
  return {
    title,
    description,
    path,
    jsonLd: [
      breadcrumb(site, [
        ['Accueil', '/'],
        ['Régions', '/regions'],
        [region.name, regionPath(region)],
        ...(department ? [[department.name, path] as [string, string]] : []),
      ]),
      {
        ...ctx,
        '@type': 'FAQPage',
        mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
    ],
  }
}

export const aboutSeo = (): PageSeo => ({
  title: 'Le projet',
  description:
    'Où Rouler recense les open mats de jiu-jitsu brésilien et de grappling en France, fait par et pour les grapplers. Les clubs publient leurs créneaux gratuitement.',
  path: '/a-propos',
})

const LEGAL_SEO = {
  mentions: {
    title: 'Mentions légales',
    description: 'Mentions légales de Où Rouler : éditeur, hébergement, origine des informations et signalement de contenu.',
    path: '/mentions-legales',
  },
  cgu: {
    title: 'Conditions d’utilisation',
    description:
      'Conditions d’utilisation de Où Rouler : rôle de l’annuaire, inscription aux open mats, sécurité sur le tatami et règles de l’espace club.',
    path: '/conditions-utilisation',
  },
  confidentialite: {
    title: 'Confidentialité et cookies',
    description:
      'Données collectées par Où Rouler, finalités, durée de conservation, sécurité, cookies et exercice de tes droits (RGPD).',
    path: '/confidentialite',
  },
} satisfies Record<string, PageSeo>

export const legalSeo = (page: keyof typeof LEGAL_SEO): PageSeo => LEGAL_SEO[page]
export const LEGAL_SEO_PAGES = Object.values(LEGAL_SEO)

export const signupSeo = (): PageSeo => ({
  title: 'Inscrire mon club',
  description:
    'Tu gères un club de JJB ou de grappling ? Crée ton espace gratuit sur Où Rouler : publie tes open mats et vois qui vient rouler.',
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
