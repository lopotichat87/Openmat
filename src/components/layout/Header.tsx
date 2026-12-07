import clsx from 'clsx'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, useLocation } from 'react-router'
import { lockScroll } from '@/lib/smooth-scroll'
import { Logo } from './Logo'
import { MobileMenu } from './MobileMenu'

const NAV = [
  { to: '/', label: 'Accueil', end: true },
  { to: '/open-mats', label: 'Open mats' },
  { to: '/regions', label: 'Régions' },
  { to: '/a-propos', label: 'Le projet' },
]

export function Header() {
  const { scrollY } = useScroll()
  const [compact, setCompact] = useState(false)
  const [open, setOpen] = useState(false)
  const location = useLocation()

  useMotionValueEvent(scrollY, 'change', (y) => setCompact(y > 80))
  useEffect(() => setOpen(false), [location.pathname])

  // menu ouvert : scroll bloqué + fermeture à la touche Échap
  useEffect(() => {
    if (!open) return
    lockScroll(true)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      lockScroll(false)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <>
    <header
      className={clsx(
        'fixed inset-x-0 top-0 z-50 transition-colors duration-500',
        compact && !open ? 'bg-void/75 backdrop-blur-md' : 'bg-transparent',
      )}
    >
      <div className="container-page flex h-20 items-center justify-between gap-8">
        <div className="flex items-center gap-12">
          <Link to="/" aria-label="Où Rouler, accueil" className="w-[140px]">
            <Logo compact={compact} />
          </Link>
          <nav aria-label="Navigation principale" className="hidden items-center gap-8 md:flex">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  clsx(
                    'label-mono transition-colors duration-200',
                    isActive ? 'text-belt' : 'text-chalk hover:text-tatami',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <Link
          to="/club"
          className="hidden items-center gap-2 rounded-tag bg-graphite/80 px-4 py-2.5 label-mono text-chalk backdrop-blur transition-colors hover:bg-slate md:inline-flex"
        >
          Espace club <span className="text-belt">↗</span>
        </Link>

        <button
          type="button"
          className="relative flex h-10 items-center gap-3 label-mono text-chalk md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {/* libellé qui défile verticalement Menu ↔ Fermer */}
          <span className="relative block h-[1.2em] overflow-hidden">
            <motion.span
              className="flex flex-col"
              animate={{ y: open ? '-50%' : '0%' }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="leading-[1.2]">Menu</span>
              <span className="leading-[1.2] text-belt">Fermer</span>
            </motion.span>
          </span>
          {/* deux traits qui se croisent en X */}
          <span aria-hidden className="relative block size-4">
            <motion.span
              className="absolute left-0 h-px w-4 bg-current"
              animate={open ? { top: '50%', rotate: 45 } : { top: '30%', rotate: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            />
            <motion.span
              className="absolute left-0 h-px w-4 bg-current"
              animate={open ? { top: '50%', rotate: -45 } : { top: '70%', rotate: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            />
          </span>
        </button>
      </div>

    </header>

    {createPortal(
      <AnimatePresence>{open && <MobileMenu items={NAV} onNavigate={() => setOpen(false)} />}</AnimatePresence>,
      document.body,
    )}
    </>
  )
}
