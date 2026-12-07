import { PageHeader } from '@/components/layout/PageHeader'
import { useAsync } from '@/hooks/use-async'
import { openMatsRepository } from '@/lib/open-mats-repository'
import { useSeo } from '@/lib/seo'
import { Filters } from '../components/Filters'
import { ResultsList } from '../components/ResultsList'
import { useFiltersFromUrl } from '../hooks/use-filters-from-url'

export function ExplorerPage() {
  useSeo({
    title: 'Annuaire des open mats de JJB et grappling',
    description: 'L’annuaire complet des open mats de jiu-jitsu brésilien, grappling et luta livre en France : horaires, mat fee, Gi ou No-Gi. Filtre par jour, tenue et niveau.',
    path: '/open-mats',
  })
  const { filters, update, reset } = useFiltersFromUrl()
  const key = JSON.stringify(filters)
  const { data, loading } = useAsync(() => openMatsRepository.list(filters), [key])

  return (
    <>
      <PageHeader
        crumbs={[{ to: '/', label: 'Accueil' }, { label: 'Open mats' }]}
        title="L’annuaire des *open mats*"
        intro="Tous les créneaux ouverts de jiu-jitsu brésilien et de grappling, en Gi comme en No-Gi. Filtre par lieu, tenue ou jour."
        aside={
          <p className="caption-mono text-chalk/60" aria-live="polite">
            <span className="text-tatami">{String(data?.length ?? 0).padStart(2, '0')}</span> résultat
            {(data?.length ?? 0) > 1 ? 's' : ''}
          </p>
        }
      />
      <div className="container-page flex flex-col gap-12 py-12 pb-[120px]">
        <Filters value={filters} onChange={update} onReset={reset} />
        <ResultsList items={data} loading={loading} />
      </div>
    </>
  )
}
