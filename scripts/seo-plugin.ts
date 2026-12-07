import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { DEPARTMENTS, REGIONS } from '../src/data/geo/france.ts'

/**
 * SEO au build :
 * - remplace %SITE_URL% dans index.html (balises canonical / Open Graph par défaut) ;
 * - écrit dist/sitemap.xml (pages fixes, régions et départements qui ont des
 *   open mats, fiches open mats publiées) et dist/robots.txt.
 *
 * Les open mats sont lus dans Firestore (API REST, lecture publique). Si la
 * lecture échoue, le sitemap liste toutes les régions et tous les départements.
 */

interface Env {
  siteUrl: string
  projectId?: string
  apiKey?: string
  appCheckDebugToken?: string
}

interface Mat {
  slug: string
  departmentCode: string
  updatedAt?: string
}

async function fetchPublishedMats({ projectId, apiKey, appCheckDebugToken }: Env): Promise<Mat[] | null> {
  if (!projectId) return null
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery${apiKey ? `?key=${apiKey}` : ''}`
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(appCheckDebugToken && { 'X-Firebase-AppCheck': appCheckDebugToken }),
      },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'openMats' }],
          where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'published' } } },
          select: { fields: [{ fieldPath: 'slug' }, { fieldPath: 'departmentCode' }, { fieldPath: 'updatedAt' }] },
        },
      }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const rows = (await res.json()) as { document?: { fields: Record<string, { stringValue?: string }> } }[]
    return rows
      .filter((r) => r.document)
      .map(({ document: d }) => ({
        slug: d!.fields.slug?.stringValue ?? '',
        departmentCode: d!.fields.departmentCode?.stringValue ?? '',
        updatedAt: d!.fields.updatedAt?.stringValue,
      }))
      .filter((m) => m.slug)
  } catch (e) {
    console.warn(`[seo] open mats non lus (${(e as Error).message}) : sitemap sans les fiches`)
    return null
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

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
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', site),
    async closeBundle() {
      if (!isBuild) return
      const mats = await fetchPublishedMats(env)
      const today = new Date().toISOString().slice(0, 10)

      const depts = new Set(mats?.map((m) => m.departmentCode))
      const deptList = mats ? DEPARTMENTS.filter((d) => depts.has(d.code)) : DEPARTMENTS
      const regionCodes = new Set(deptList.map((d) => d.regionCode))
      const regionList = REGIONS.filter((r) => regionCodes.has(r.code))

      const urls: { loc: string; priority: string; changefreq: string; lastmod?: string }[] = [
        { loc: '/', priority: '1.0', changefreq: 'daily' },
        { loc: '/open-mats', priority: '0.9', changefreq: 'daily' },
        { loc: '/regions', priority: '0.8', changefreq: 'weekly' },
        ...regionList.map((r) => ({ loc: `/regions/${r.slug}`, priority: '0.8', changefreq: 'weekly' })),
        ...deptList.map((d) => {
          const r = REGIONS.find((x) => x.code === d.regionCode)!
          return { loc: `/regions/${r.slug}/${d.slug}`, priority: '0.7', changefreq: 'weekly' }
        }),
        ...(mats ?? []).map((m) => ({
          loc: `/open-mats/${encodeURIComponent(m.slug)}`,
          priority: '0.9',
          changefreq: 'weekly',
          lastmod: m.updatedAt?.slice(0, 10),
        })),
        { loc: '/club/inscription', priority: '0.5', changefreq: 'monthly' },
        { loc: '/a-propos', priority: '0.4', changefreq: 'monthly' },
      ]

      const xml =
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        urls
          .map(
            (u) =>
              `  <url><loc>${esc(site + u.loc)}</loc><lastmod>${u.lastmod ?? today}</lastmod>` +
              `<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`,
          )
          .join('\n') +
        '\n</urlset>\n'

      const robots = [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /club',
        'Allow: /club/inscription',
        '',
        `Sitemap: ${site}/sitemap.xml`,
        '',
      ].join('\n')

      writeFileSync(resolve(outDir, 'sitemap.xml'), xml)
      writeFileSync(resolve(outDir, 'robots.txt'), robots)
      console.log(`[seo] sitemap.xml (${urls.length} adresses, ${mats?.length ?? 0} open mats) et robots.txt → ${site}`)
    },
  }
}
