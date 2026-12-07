import { motion } from 'motion/react'
import { Link } from 'react-router'
import { Tag } from '@/components/ui/Tag'
import { DISCIPLINE_LABEL, formatRecurrence } from '@/lib/labels'
import type { OpenMat } from '@/lib/types'
import { OpenMatPoster } from './OpenMatPoster'

export function OpenMatCard({ om, index = 0 }: { om: OpenMat; index?: number }) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 20, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.5, delay: Math.min(index, 8) * 0.04, ease: [0.16, 1, 0.3, 1] }}
      className="group relative flex flex-col overflow-hidden rounded-card border hairline bg-carbon transition-colors duration-300 hover:border-chalk/40"
    >
      <Link to={`/open-mats/${om.slug}`} className="flex h-full flex-col">
        {/* affiche générée, unique pour chaque open mat */}
        <OpenMatPoster om={om} />

        <div className="flex flex-1 flex-col gap-4 p-5">
          <div className="flex items-start justify-between gap-4">
            <h3 className="text-heading-sm transition-colors group-hover:text-tatami">{om.title}</h3>
            <span aria-hidden className="mt-1 text-belt transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </div>
          <div className="mt-auto flex flex-wrap items-center gap-2">
            {om.disciplines.map((d) => (
              <Tag key={d}>{DISCIPLINE_LABEL[d]}</Tag>
            ))}
            <span className="ml-auto caption-mono text-chalk/45">{formatRecurrence(om.schedules[0])}</span>
          </div>
        </div>
      </Link>
    </motion.article>
  )
}
