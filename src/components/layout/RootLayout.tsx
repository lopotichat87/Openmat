import Lenis from 'lenis'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router'
import { prefersReducedMotion } from '@/components/effects/noise'
import { setLenis } from '@/lib/smooth-scroll'
import { Footer } from './Footer'
import { Header } from './Header'

export function RootLayout() {
  const { pathname } = useLocation()
  const lenisRef = useRef<Lenis | null>(null)

  // Smooth scroll inertiel, désactivé si l'utilisateur réduit les animations
  useEffect(() => {
    // le navigateur ne doit pas restaurer une position au rechargement
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    if (prefersReducedMotion()) return
    const lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4) })
    lenisRef.current = lenis
    setLenis(lenis)
    let raf = 0
    const loop = (time: number) => {
      lenis.raf(time)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      lenis.destroy()
      lenisRef.current = null
      setLenis(null)
    }
  }, [])

  // Chaque nouvelle page s'ouvre tout en haut, sans animation.
  // (Les filtres ne changent que les paramètres d'URL : ils ne déclenchent pas ce retour.)
  useLayoutEffect(() => {
    lenisRef.current?.scrollTo(0, { immediate: true, force: true })
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-carbon focus:p-3">
        Aller au contenu
      </a>
      <Header />
      <main id="contenu">
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
