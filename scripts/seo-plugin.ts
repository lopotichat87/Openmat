import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { Plugin } from 'vite'
import { DEPARTMENTS, REGIONS } from '../src/data/geo/france.ts'
import {
  DEFAULT_DESCRIPTION,
  aboutSeo,
  LEGAL_SEO_PAGES,
  explorerSeo,
  fullTitle,
  homeSeo,
  openMatSeo,
  regionPath,
  regionSeo,
  regionsSeo,
  signupSeo,
  type PageSeo,
} from '../src/lib/seo-content.ts'
import type { OpenMat } from '../src/lib/types.ts'

/**
 * SEO au build. Le site est une application React : sans ce plugin, Google et
 * les aperçus de liens (WhatsApp, Instagram, iMessage…) verraient la même page
 * vide partout. Ici, chaque page publique reçoit son propre fichier HTML avec
 * titre, description, image, canonical et données structurées :
 *   dist/index.html, dist/open-mats/index.html, dist/regions/<région>/index.html…
 * dist/spa.html est la page neutre servie pour tout le reste (admin, club…).
 *
 * Écrit aussi dist/sitemap.xml et dist/robots.txt.
 *
 * Les fiches open mats sont lues dans Firestore. App Check y étant imposé, il
 * faut la variable de build APPCHECK_DEBUG_TOKEN ; sans elle, les fiches ne
 * sont pas pré-rendues (elles s'affichent quand même, en JavaScript).
 */

interface Env {
  siteUrl: string
  projectId?: string
  apiKey?: string
  appId?: string
  appCheckDebugToken?: string
}

type Mat = Parameters<typeof openMatSeo>[1] & { updatedAt?: string }

/* ───────── lecture Firestore (API REST) ───────── */

type FsValue = {
  stringValue?: string
  integerValue?: string
  doubleValue?: number
  booleanValue?: boolean
  nullValue?: null
  arrayValue?: { values?: FsValue[] }
  mapValue?: { fields?: Record<string, FsValue> }
}

function fromFs(v: FsValue): unknown {
  if ('stringValue' in v) return v.stringValue
  if ('integerValue' in v) return Number(v.integerValue)
  if ('doubleValue' in v) return v.doubleValue
  if ('booleanValue' in v) return v.booleanValue
  if ('arrayValue' in v) return (v.arrayValue?.values ?? []).map(fromFs)
  if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue?.fields ?? {}).map(([k, x]) => [k, fromFs(x)]))
  return null
}

const FIELDS: (keyof OpenMat)[] = [
  'slug', 'title', 'club', 'city', 'address', 'postalCode', 'departmentCode',
  'attire', 'price', 'schedules', 'description', 'coords', 'contact', 'updatedAt',
]

async function fetchPublishedMats({ projectId, apiKey, appId, appCheckDebugToken }: Env): Promise<Mat[] | null> {
  if (!projectId) return null
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery${apiKey ? `?key=${apiKey}` : ''}`
  try {
    let appCheck: string | undefined
    if (appCheckDebugToken && apiKey && appId) appCheck = await exchangeDebugToken(projectId, apiKey, appId, appCheckDebugToken)
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(appCheck && { 'X-Firebase-AppCheck': appCheck }) },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'openMats' }],
          where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'published' } } },
          select: { fields: FIELDS.map((fieldPath) => ({ fieldPath })) },
        },
      }),
      signal: AbortSignal.timeout(15_000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const rows = (await res.json()) as { document?: { fields: Record<string, FsValue> } }[]
    return rows
      .filter((r) => r.document)
      .map((r) => fromFs({ mapValue: { fields: r.document!.fields } }) as Mat)
      .filter((m) => m.slug && m.title)
      .map((m) => ({ ...m, schedules: m.schedules ?? [], description: m.description ?? '' }))
  } catch (e) {
    console.warn(`[seo] open mats non lus (${(e as Error).message}) : fiches non pré-rendues`)
    return null
  }
}

/** Jeton de débogage App Check → jeton App Check utilisable par l'API Firestore. */
async function exchangeDebugToken(projectId: string, apiKey: string, appId: string, debugToken: string) {
  const res = await fetch(
    `https://firebaseappcheck.googleapis.com/v1/projects/${projectId}/apps/${appId}:exchangeDebugToken?key=${apiKey}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ debugToken }) },
  )
  if (!res.ok) throw new Error(`App Check ${res.status}`)
  return ((await res.json()) as { token: string }).token
}

/* ───────── balises ───────── */

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
// JSON dans <script> : on neutralise « </script> »
const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c')

function headTags(site: string, seo: PageSeo | null) {
  const title = fullTitle(seo?.title)
  const description = seo?.description ?? DEFAULT_DESCRIPTION
  const image = seo?.image ?? `${site}/og.png`
  const url = seo?.path ? site + seo.path : undefined
  const tags = [
    `<title>${xml(title)}</title>`,
    `<meta name="description" content="${attr(description)}" />`,
    `<meta name="robots" content="${seo?.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1'}" />`,
    url && `<link rel="canonical" href="${attr(url)}" />`,
    `<meta property="og:type" content="${seo?.type ?? 'website'}" />`,
    `<meta property="og:title" content="${attr(title)}" />`,
    `<meta property="og:description" content="${attr(description)}" />`,
    url && `<meta property="og:url" content="${attr(url)}" />`,
    `<meta property="og:image" content="${attr(image)}" />`,
    `<meta property="og:image:alt" content="${attr(seo?.imageAlt ?? title)}" />`,
    `<meta name="twitter:title" content="${attr(title)}" />`,
    `<meta name="twitter:description" content="${attr(description)}" />`,
    `<meta name="twitter:image" content="${attr(image)}" />`,
    seo?.jsonLd && `<script type="application/ld+json" id="seo-jsonld">${json(seo.jsonLd)}</script>`,
  ]
  return tags.filter(Boolean).join('\n    ')
}

const MARKER = /<!-- seo:[^>]*-->/

export function seoPlugin(env: Env): Plugin {
  const site = env.siteUrl.replace(/\/$/, '')
  let outDir = 'dist'
  let isBuild = false

  return {
    name: 'openmat-seo',
    configResolved(c) {
      outDir = resolve(c.root, c.build.outDir)
      isBuild = c.command === 'build'
    },
    // en développement : balises de l'accueil (le hook useSeo prend le relais)
    transformIndexHtml: (html) => (isBuild ? html : html.replace(MARKER, headTags(site, homeSeo(site)))),
    async closeBundle() {
      if (!isBuild) return
      const template = readFileSync(resolve(outDir, 'index.html'), 'utf8')
      const write = (path: string, seo: PageSeo | null) => {
        const file = path === '/' ? 'index.html' : path === '__spa' ? 'spa.html' : `${path.slice(1)}/index.html`
        const target = resolve(outDir, file)
        mkdirSync(dirname(target), { recursive: true })
        writeFileSync(target, template.replace(MARKER, headTags(site, seo)))
      }

      const mats = await fetchPublishedMats(env)
      const today = new Date().toISOString().slice(0, 10)

      // pages pré-rendues
      const pages: PageSeo[] = [
        homeSeo(site),
        explorerSeo(),
        regionsSeo(site),
        ...REGIONS.map((r) => regionSeo(site, r)),
        ...DEPARTMENTS.map((d) => regionSeo(site, REGIONS.find((r) => r.code === d.regionCode)!, d)),
        aboutSeo(),
        signupSeo(),
        ...LEGAL_SEO_PAGES,
        ...(mats ?? []).map((m) => openMatSeo(site, m)),
      ]
      for (const p of pages) write(p.path!, p)
      write('__spa', null) // page neutre (admin, espace club, fiches non pré-rendues)

      // sitemap : seulement les régions / départements qui ont des open mats (si connus)
      const depts = new Set(mats?.map((m) => m.departmentCode))
      const deptList = mats ? DEPARTMENTS.filter((d) => depts.has(d.code)) : DEPARTMENTS
      const regionList = REGIONS.filter((r) => deptList.some((d) => d.regionCode === r.code))
      const urls: { loc: string; priority: string; changefreq: string; lastmod?: string }[] = [
        { loc: '/', priority: '1.0', changefreq: 'daily' },
        { loc: '/open-mats', priority: '0.9', changefreq: 'daily' },
        { loc: '/regions', priority: '0.8', changefreq: 'weekly' },
        ...regionList.map((r) => ({ loc: regionPath(r), priority: '0.8', changefreq: 'weekly' })),
        ...deptList.map((d) => ({
          loc: regionPath(REGIONS.find((r) => r.code === d.regionCode)!, d),
          priority: '0.7',
          changefreq: 'weekly',
        })),
        ...(mats ?? []).map((m) => ({
          loc: `/open-mats/${encodeURIComponent(m.slug)}`,
          priority: '0.9',
          changefreq: 'weekly',
          lastmod: m.updatedAt?.slice(0, 10),
        })),
        { loc: '/club/inscription', priority: '0.5', changefreq: 'monthly' },
        { loc: '/a-propos', priority: '0.4', changefreq: 'monthly' },
        ...LEGAL_SEO_PAGES.map((p) => ({ loc: p.path!, priority: '0.2', changefreq: 'yearly' })),
      ]
      writeFileSync(
        resolve(outDir, 'sitemap.xml'),
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          urls
            .map(
              (u) =>
                `  <url><loc>${xml(site + u.loc)}</loc><lastmod>${u.lastmod ?? today}</lastmod>` +
                `<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`,
            )
            .join('\n') +
          '\n</urlset>\n',
      )
      writeFileSync(
        resolve(outDir, 'robots.txt'),
        ['User-agent: *', 'Allow: /', 'Disallow: /admin', 'Disallow: /club', 'Allow: /club/inscription', '', `Sitemap: ${site}/sitemap.xml`, ''].join('\n'),
      )
      console.log(
        `[seo] ${pages.length} pages pré-rendues (${mats?.length ?? 0} fiches), sitemap ${urls.length} adresses → ${site}`,
      )
    },
  }
}
