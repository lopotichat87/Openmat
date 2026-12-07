import { RegionGrid } from '@/features/open-mats/components/RegionGrid'
import { WordRow } from './WordRow'

export function Regions() {
  return (
    <section className="flex flex-col gap-[50px] py-[120px] md:gap-[80px]">
      <WordRow labels={['Par', 'Région', 'Par', 'Département']} words={['Toute', 'la', '*France']} />
      <div className="container-page">
        <RegionGrid onlyActive />
      </div>
    </section>
  )
}
