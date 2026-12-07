import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { clubLogout } from '@/lib/club-auth'
import { IDLE_FLAG, useIdleLogout } from '@/lib/security'
import { clubPreviewEnabled } from './dev-preview'
import { ToastProvider } from '@/features/admin/components/toast'
import { ClubDataProvider, useClubData } from './club-context'
import { useSeo } from '@/lib/seo'

const NAV = [
  { to: '/club', label: 'Tableau de bord', end: true },
  { to: '/club/inscrits', label: 'Inscrits', badge: true },
  { to: '/club/open-mats', label: 'Mes open mats', end: true },
  { to: '/club/open-mats/nouveau', label: 'Ajouter un open mat' },
]

/** Coquille de l'espace club (même structure que le back-office admin). */
export function ClubLayout() {
  useSeo({ title: 'Espace club', noindex: true })
  return (
    <ToastProvider>
      <ClubDataProvider>
        <Shell />
      </ClubDataProvider>
    </ToastProvider>
  )
}

function Shell() {
  const { club, unseen } = useClubData()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
    setMenuOpen(false)
  }, [pathname])

  const onLogout = async () => {
    await clubLogout()
    navigate('/club/connexion', { replace: true })
  }

  // 2 h sans activité : déconnexion (ordinateur partagé, téléphone perdu…)
  useIdleLogout(
    'club',
    2 * 60 * 60 * 1000,
    () => {
      sessionStorage.setItem(IDLE_FLAG, 'club')
      onLogout()
    },
    !clubPreviewEnabled(),
  )

  const nav = (
    <nav aria-label="Espace club" className="flex flex-col gap-1">
      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            clsx(
              'flex items-center justify-between rounded-tag px-3 py-2.5 text-[15px] transition-colors',
              isActive ? 'bg-slate text-chalk' : 'text-chalk/60 hover:bg-graphite hover:text-chalk',
            )
          }
        >
          {item.label}
          {item.badge && unseen.length > 0 && (
            <span className="rounded-[4px] bg-tatami px-1.5 py-0.5 font-mono text-[11px] text-void">{unseen.length}</span>
          )}
        </NavLink>
      ))}
    </nav>
  )

  const footer = (
    <div className="flex flex-col gap-3 border-t hairline pt-5">
      <a href="/" target="_blank" rel="noreferrer" className="caption-mono text-chalk/50 hover:text-chalk">
        Voir le site ↗
      </a>
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 truncate text-[13px] text-chalk/45">{club.email}</span>
        <button type="button" onClick={onLogout} className="shrink-0 caption-mono text-belt hover:underline">
          Déconnexion
        </button>
      </div>
    </div>
  )

  const brand = (
    <span className="flex min-w-0 items-center gap-2 font-mono text-[12px] tracking-[0.1em] uppercase">
      <span className="grid shrink-0 grid-cols-2 gap-[2px]">
        <span className="size-[6px] bg-tatami" />
        <span className="size-[6px] bg-chalk" />
        <span className="size-[6px] bg-chalk" />
        <span className="size-[6px] bg-chalk/35" />
      </span>
      <span className="truncate">
        Où Rouler <span className="text-chalk/40">/ club</span>
      </span>
    </span>
  )

  return (
    <div className="min-h-svh bg-void text-chalk lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-svh flex-col justify-between border-r hairline p-5 lg:flex">
        <div className="flex flex-col gap-8">
          <Link to="/club" className="px-3">
            {brand}
          </Link>
          <div className="rounded-card border hairline bg-carbon p-4">
            <p className="caption-mono text-chalk/40">Ton club</p>
            <p className="mt-2 text-[17px] leading-tight">{club.name}</p>
            <p className="mt-1 text-[13px] text-chalk/45">
              {club.city} · {club.departmentCode}
            </p>
          </div>
          {nav}
        </div>
        {footer}
      </aside>

      <div className="sticky top-0 z-30 flex items-center justify-between border-b hairline bg-void/90 px-5 py-4 backdrop-blur lg:hidden">
        <Link to="/club">{brand}</Link>
        <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} className="hit label-mono">
          {menuOpen ? 'Fermer' : 'Menu'}
          {unseen.length > 0 && !menuOpen && <span className="ml-2 text-tatami">· {unseen.length}</span>}
        </button>
      </div>
      {menuOpen && (
        <div className="flex flex-col gap-6 border-b hairline bg-carbon p-5 lg:hidden">
          {nav}
          {footer}
        </div>
      )}

      <main className="min-w-0 px-5 py-8 md:px-10 md:py-12">
        <div className="mx-auto max-w-[1180px]">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
