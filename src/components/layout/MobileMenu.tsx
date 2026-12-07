import clsx from 'clsx'
import { motion, type Variants } from 'motion/react'
import { NavLink } from 'react-router'
import { ParticleField } from '@/components/effects/ParticleField'

export interface NavItem {
  to: string
  label: string
  end?: boolean
}

const EASE = [0.16, 1, 0.3, 1] as const
const EASE_IN = [0.7, 0, 0.84, 0] as const

/**
 * Rideau plein écran : il se déploie en cercle depuis le bouton Menu (en haut à droite)
 * et se referme vers lui. Les liens arrivent en cascade, flou → net.
 */
const curtain: Variants = {
  closed: {
    clipPath: 'circle(0px at calc(100% - 44px) 40px)',
    transition: { duration: 0.6, ease: EASE_IN, delay: 0.25 },
  },
  open: {
    clipPath: 'circle(150% at calc(100% - 44px) 40px)',
    transition: { duration: 0.9, ease: EASE },
  },
}

const list: Variants = {
  closed: { transition: { staggerChildren: 0.04, staggerDirection: -1 } },
  open: { transition: { staggerChildren: 0.07, delayChildren: 0.25 } },
}

const item: Variants = {
  closed: { opacity: 0, y: 40, filter: 'blur(10px)', transition: { duration: 0.3, ease: EASE_IN } },
  open: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease: EASE } },
}

const footer: Variants = {
  closed: { opacity: 0, transition: { duration: 0.2 } },
  open: { opacity: 1, transition: { duration: 0.6, delay: 0.6 } },
}

export function MobileMenu({ items, onNavigate }: { items: NavItem[]; onNavigate: () => void }) {
  return (
    <motion.div
      id="mobile-nav"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      variants={curtain}
      initial="closed"
      animate="open"
      exit="closed"
      className="fixed inset-0 z-40 flex flex-col bg-carbon md:hidden"
    >
      <ParticleField className="pointer-events-none absolute inset-0 h-full w-full opacity-40" density={60} />

      <motion.nav variants={list} aria-label="Navigation mobile" className="container-page relative mt-28 flex flex-1 flex-col">
        {items.map((it, i) => (
          <motion.div key={it.to} variants={item} className="border-b hairline">
            <NavLink
              to={it.to}
              end={it.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                clsx(
                  'group flex items-baseline justify-between gap-4 py-5 text-[40px] leading-none tracking-[-0.03em] transition-colors sm:text-[56px]',
                  isActive ? 'text-tatami' : 'text-chalk active:text-tatami',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span>{it.label}</span>
                  <span className={clsx('caption-mono', isActive ? 'text-belt' : 'text-chalk/40')}>0{i + 1}</span>
                </>
              )}
            </NavLink>
          </motion.div>
        ))}
      </motion.nav>

      <motion.div variants={footer} className="container-page relative flex items-end justify-between gap-6 pb-10">
        <div>
          <p className="caption-mono text-chalk/50">Couverture</p>
          <p className="mt-2 text-chalk/80">18 régions · 101 départements</p>
        </div>
        <NavLink
          to="/club"
          onClick={onNavigate}
          className="inline-flex items-center gap-2 rounded-tag border border-belt px-4 py-3 label-mono text-belt"
        >
          Espace club <span aria-hidden>→</span>
        </NavLink>
      </motion.div>
    </motion.div>
  )
}
