import clsx from 'clsx'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { REGIONS } from '@/data/geo/france'
import { useAsync } from '@/hooks/use-async'
import { openMatsRepository } from '@/lib/open-mats-repository'

interface Props {
  /**
   * N'affiche que les régions qui ont au moins un open mat publié, de la plus
   * fournie à la moins fournie : la grille grandit à mesure que les clubs s'inscrivent.
   */
  onlyActive?: boolean
}

/** Grille des régions avec le nombre d'open mats référencés. */
export function RegionGrid({ onlyActive = false }: Props) {
  const { data: counts, loading } = useAsync(() => openMatsRepository.countByRegion(), [])

  const regions = onlyActive
    ? REGIONS.filter((r) => (counts?.[r.code] ?? 0) > 0).sort((a, b) => (counts![b.code] ?? 0) - (counts![a.code] ?? 0))
    : REGIONS

  // la grille n'apparaît qu'une fois les chiffres connus (pas de saut de mise en page)
  if (onlyActive && loading) return null

  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {regions.map((r, i) => {
        const n = counts?.[r.code] ?? 0
        return (
          <motion.li
            key={r.code}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-5%' }}
            transition={{ duration: 0.7, delay: (i % 3) * 0.08, ease: [0.16, 1, 0.3, 1] }}
          >
            <Link
              to={`/regions/${r.slug}`}
              className="group flex h-full min-h-[150px] flex-col justify-between rounded-card border hairline bg-carbon p-6 transition-colors duration-300 hover:border-tatami/60 hover:bg-graphite"
            >
              <div className="flex items-start justify-between caption-mono text-chalk/50">
                <span>Région {r.code}</span>
                <span className={clsx(n > 0 ? 'text-tatami' : 'text-chalk/40')}>
                  {String(n).padStart(2, '0')} open mat{n > 1 ? 's' : ''}
                </span>
              </div>
              <div className="flex items-end justify-between gap-4">
                <span className="text-heading-sm transition-colors group-hover:text-tatami">{r.name}</span>
                <span aria-hidden className="text-belt transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </div>
            </Link>
          </motion.li>
        )
      })}
      {onlyActive && (
        <motion.li
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-5%' }}
          transition={{ duration: 0.7, delay: (regions.length % 3) * 0.08, ease: [0.16, 1, 0.3, 1] }}
        >
          <Link
            to="/club/inscription"
            className="group flex h-full min-h-[150px] flex-col justify-between rounded-card border border-dashed hairline p-6 transition-colors duration-300 hover:border-tatami/60"
          >
            <span className="caption-mono text-chalk/50">Ta région n'y est pas ?</span>
            <div className="flex items-end justify-between gap-4">
              <span className="text-heading-sm text-chalk/70 transition-colors group-hover:text-tatami">Inscris ton club</span>
              <span aria-hidden className="text-belt transition-transform duration-300 group-hover:translate-x-1">
                →
              </span>
            </div>
          </Link>
        </motion.li>
      )}
    </ul>
  )
}
