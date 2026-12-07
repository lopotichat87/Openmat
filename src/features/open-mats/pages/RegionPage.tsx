import clsx from 'clsx'
import { Link, useParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { getDepartment, getDepartmentsOfRegion, getRegion } from '@/data/geo/france'
import { useAsync } from '@/hooks/use-async'
import { openMatsRepository } from '@/lib/open-mats-repository'
import { breadcrumb, useSeo } from '@/lib/seo'
import { NotFoundPage } from '@/features/misc/NotFoundPage'
import { Filters } from '../components/Filters'
import { ResultsList } from '../components/ResultsList'
import { useFiltersFromUrl } from '../hooks/use-filters-from-url'

/** Page région, et page département quand `:department` est présent dans l'URL. */
export function RegionPage() {
  const params = useParams()
  const region = getRegion(params.region ?? '')
  const department = params.department ? getDepartment(params.department) : undefined
  const { filters, update, reset } = useFiltersFromUrl()

  const scoped = { ...filters, region: region?.slug, department: department?.code }
  const key = JSON.stringify(scoped)
  const { data, loading } = useAsync(() => openMatsRepository.list(scoped), [key])
  const { data: deptCounts } = useAsync(() => openMatsRepository.countByDepartment(), [])

  const invalid = !region || (params.department && (!department || department.regionCode !== region.code))
  const place = department ? `${department.name} (${department.code})` : region?.name
  const path = region ? `/regions/${region.slug}${department ? `/${department.slug}` : ''}` : undefined
  useSeo({
    title: invalid ? 'Page introuvable' : `Open mats JJB et grappling — ${place}`,
    description: invalid
      ? undefined
      : `Tous les open mats de jiu-jitsu brésilien et de grappling ${department ? `dans le département ${department.name}` : `en ${region!.name}`} : clubs, horaires, mat fee, Gi ou No-Gi.`,
    path,
    noindex: Boolean(invalid),
    jsonLd:
      invalid || !region
        ? undefined
        : breadcrumb([
            ['Accueil', '/'],
            ['Régions', '/regions'],
            [region.name, `/regions/${region.slug}`],
            ...(department ? [[department.name, path!] as [string, string]] : []),
          ]),
  })

  if (!region || (params.department && (!department || department.regionCode !== region.code))) {
    return <NotFoundPage />
  }

  const departments = getDepartmentsOfRegion(region.code)
  const title = department ? `${department.name} *(${department.code})*` : `Open mats en\n*${region.name}*`

  return (
    <>
      <PageHeader
        crumbs={[
          { to: '/', label: 'Accueil' },
          { to: '/regions', label: 'Régions' },
          department ? { to: `/regions/${region.slug}`, label: region.name } : { label: region.name },
          ...(department ? [{ label: department.name }] : []),
        ]}
        title={title}
        intro={
          department
            ? `Les open mats de jiu-jitsu et de grappling dans le département ${department.name}.`
            : `${departments.length} département${departments.length > 1 ? 's' : ''} couvert${departments.length > 1 ? 's' : ''}. Sélectionne-en un pour affiner.`
        }
        aside={
          <p className="caption-mono text-chalk/60" aria-live="polite">
            <span className="text-tatami">{String(data?.length ?? 0).padStart(2, '0')}</span> open mat
            {(data?.length ?? 0) > 1 ? 's' : ''}
          </p>
        }
      />

      <div className="container-page flex flex-col gap-12 py-12 pb-[120px]">
        <nav aria-label="Départements" className="flex flex-wrap gap-2">
          <Link
            to={`/regions/${region.slug}`}
            className={clsx(
              'rounded-tag border px-3 py-2 label-mono transition-colors',
              !department ? 'border-tatami/60 text-tatami' : 'hairline text-chalk/70 hover:text-chalk',
            )}
          >
            Toute la région
          </Link>
          {departments.map((d) => {
            const n = deptCounts?.[d.code] ?? 0
            return (
              <Link
                key={d.code}
                to={`/regions/${region.slug}/${d.slug}`}
                className={clsx(
                  'rounded-tag border px-3 py-2 label-mono transition-colors',
                  department?.code === d.code ? 'border-tatami/60 text-tatami' : 'hairline text-chalk/70 hover:text-chalk',
                )}
              >
                {d.code} {d.name}
                <span className={clsx('ml-2', n ? 'text-tatami' : 'text-chalk/30')}>{n}</span>
              </Link>
            )
          })}
        </nav>

        <Filters value={filters} onChange={update} onReset={reset} hideGeo />
        <ResultsList items={data} loading={loading} />
      </div>
    </>
  )
}
