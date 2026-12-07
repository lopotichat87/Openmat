import { PageHeader } from '@/components/layout/PageHeader'
import { breadcrumb, useSeo } from '@/lib/seo'
import { DepartmentSearch } from '../components/DepartmentSearch'
import { RegionGrid } from '../components/RegionGrid'

export function RegionsPage() {
  useSeo({
    title: 'Open mats par région et département',
    description: 'Trouve un open mat de JJB ou de grappling dans ta région : les 18 régions et 101 départements de France, avec les créneaux de chaque club.',
    path: '/regions',
    jsonLd: breadcrumb([['Accueil', '/'], ['Régions', '/regions']]),
  })
  return (
    <>
      <PageHeader
        crumbs={[{ to: '/', label: 'Accueil' }, { label: 'Régions' }]}
        title="Toutes les *régions*"
        intro="Choisis ta région, puis ton département, pour voir les open mats autour de chez toi."
      />
      <div className="container-page py-12 pb-[120px]">
        <DepartmentSearch className="mb-10 max-w-[720px]" />
        <RegionGrid />
      </div>
    </>
  )
}
