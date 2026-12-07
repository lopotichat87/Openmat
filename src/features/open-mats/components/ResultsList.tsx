import { AnimatePresence } from 'motion/react'
import type { OpenMat } from '@/lib/types'
import { OpenMatCard } from './OpenMatCard'

export function ResultsList({ items, loading }: { items: OpenMat[] | undefined; loading: boolean }) {
  if (loading && !items) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-[280px] animate-pulse rounded-card border hairline bg-carbon" />
        ))}
      </div>
    )
  }

  if (!items || items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-card border border-dashed border-chalk/20 px-6 py-20 text-center">
        <p className="caption-mono text-chalk/50">Aucun résultat</p>
        <p className="max-w-md text-heading-sm">Pas encore d’open mat référencé ici.</p>
        <p className="max-w-md text-chalk/60">
          Élargis les filtres : de nouveaux open mats sont ajoutés par les clubs chaque semaine.
        </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <AnimatePresence>
        {items.map((om, i) => (
          <OpenMatCard key={om.id} om={om} index={i} />
        ))}
      </AnimatePresence>
    </div>
  )
}
