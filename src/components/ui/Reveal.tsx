import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

const EASE = [0.16, 1, 0.3, 1] as const

/**
 * Entrée d'une section : léger fondu + montée de 20 px, une seule fois.
 * `onMount` : joue dès l'affichage (haut de page) au lieu d'attendre le scroll.
 * Désactivé si le système demande de réduire les animations.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  onMount = false,
}: {
  children: ReactNode
  className?: string
  delay?: number
  onMount?: boolean
}) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  const to = { opacity: 1, y: 0 }
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      {...(onMount ? { animate: to } : { whileInView: to, viewport: { once: true, margin: '-8%' } })}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}
