import { PageHeader } from '@/components/layout/PageHeader'
import { Reveal } from '@/components/ui/Reveal'
import { siteUrl, useSeo } from '@/lib/seo'
import { regionsSeo } from '@/lib/seo-content'
import { DepartmentSearch } from '../components/DepartmentSearch'
import { RegionGrid } from '../components/RegionGrid'

export function RegionsPage() {
  useSeo(regionsSeo(siteUrl()))
  return (
    <>
      <PageHeader
        crumbs={[{ to: '/', label: 'Accueil' }, { label: 'Régions' }]}
        title="Toutes les *régions*"
        intro="Choisis ta région, puis ton département, pour voir les open mats autour de chez toi."
      />
      <div className="container-page py-12 pb-[120px]">
        <Reveal onMount delay={0.4} className="relative z-10 mb-10 max-w-[720px]">
          <DepartmentSearch />
        </Reveal>
        <RegionGrid />
      </div>
    </>
  )
}
