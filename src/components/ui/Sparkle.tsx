import clsx from 'clsx'
import { motion } from 'motion/react'

/** Astérisque "tracé à la main" qui marque les transitions de section. Se dessine à l'apparition. */
export function Sparkle({ className }: { className?: string }) {
  // 8 branches avec de légères irrégularités pour l'effet manuscrit
  const rays = [
    [32, 4, 33, 60],
    [6, 18, 58, 46],
    [4, 34, 60, 30],
    [10, 54, 54, 8],
    [18, 6, 46, 58],
  ]
  return (
    <svg viewBox="0 0 64 64" className={clsx('text-tatami', className)} aria-hidden>
      {rays.map(([x1, y1, x2, y2], i) => (
        <motion.line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: '-10%' }}
          transition={{ duration: 0.6, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
    </svg>
  )
}
