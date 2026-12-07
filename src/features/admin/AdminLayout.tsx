import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useStoreVersion } from '@/hooks/use-store-version'
import { logout, useAdminSession } from '@/lib/auth'
import { IDLE_FLAG, useIdleLogout } from '@/lib/security'
import { useAsync } from '@/hooks/use-async'
import { adminRepository } from '@/lib/admin-repository'
import { useClubs } from './AdminClubsPage'
import { ToastProvider } from './components/toast'
import { useSeo } from '@/lib/seo'

const NAV = [
  { to: '/admin', label: 'Tableau de bord', end: true },
  { to: '/admin?statut=pending', label: 'À valider', badge: 'mats' },
  { to: '/admin/clubs', label: 'Clubs', badge: 'clubs' },
  { to: '/admin/open-mats/nouveau', label: 'Ajouter un open mat' },
]

/** Coquille du back-office : barre latérale, contenu, notifications. */
export function AdminLayout() {
  useSeo({ title: 'Back-office', noindex: true })
  const session = useAdminSession()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const version = useStoreVersion()
  const { data: counts } = useAsync(() => adminRepository.counts(), [version])
  const { clubs } = useClubs()
  const pendingClubs = (clubs ?? []).filter((c) => c.status === 'pending').length
  const badges: Record<string, number> = { mats: counts?.pending ?? 0, clubs: pendingClubs }
  const pending = badges.mats + pendingClubs

  // mises à jour en direct (nouvelle proposition, autre admin…)
  useEffect(() => adminRepository.watch?.(), [])

  useEffect(() => {
    window.scrollTo(0, 0)
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    document.title = 'Back-office — Où Rouler'
  }, [])

  const isActive = (to: string, end?: boolean) => {
    const [path, query] = to.split('?')
    if (query) return pathname === path && search.includes(query)
    if (end) return pathname === path && !search.includes('statut=pending')
    return pathname.startsWith(path)
  }

  const onLogout = async () => {
    await logout()
    navigate('/admin/connexion', { replace: true })
  }

  // 30 min sans activité : déconnexion du back-office
  useIdleLogout('admin', 30 * 60 * 1000, () => {
    sessionStorage.setItem(IDLE_FLAG, 'admin')
    onLogout()
  })

  const nav = (
    <nav aria-label="Back-office" className="flex flex-col gap-1">
      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={clsx(
            'flex items-center justify-between rounded-tag px-3 py-2.5 text-[15px] transition-colors',
            isActive(item.to, item.end) ? 'bg-slate text-chalk' : 'text-chalk/60 hover:bg-graphite hover:text-chalk',
          )}
        >
          {item.label}
          {item.badge && badges[item.badge] > 0 && (
            <span className="rounded-[4px] bg-[#FFB000] px-1.5 py-0.5 font-mono text-[11px] text-void">{badges[item.badge]}</span>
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
        <span className="min-w-0 truncate text-[13px] text-chalk/45">{session?.email}</span>
        <button type="button" onClick={onLogout} className="shrink-0 caption-mono text-belt hover:underline">
          Déconnexion
        </button>
      </div>
    </div>
  )

  return (
    <ToastProvider>
      <div className="min-h-svh bg-void text-chalk lg:grid lg:grid-cols-[248px_1fr]">
        {/* barre latérale (desktop) */}
        <aside className="sticky top-0 hidden h-svh flex-col justify-between border-r hairline p-5 lg:flex">
          <div className="flex flex-col gap-8">
            <Link to="/admin" className="flex items-center gap-2 px-3 font-mono text-[12px] tracking-[0.1em] uppercase">
              <span className="grid grid-cols-2 gap-[2px]">
                <span className="size-[6px] bg-tatami" />
                <span className="size-[6px] bg-chalk" />
                <span className="size-[6px] bg-chalk" />
                <span className="size-[6px] bg-chalk/35" />
              </span>
              Où Rouler <span className="text-chalk/40">/ admin</span>
            </Link>
            {nav}
          </div>
          {footer}
        </aside>

        {/* barre du haut (mobile) */}
        <div className="sticky top-0 z-30 flex items-center justify-between border-b hairline bg-void/90 px-5 py-4 backdrop-blur lg:hidden">
          <Link to="/admin" className="font-mono text-[12px] tracking-[0.1em] uppercase">
            Où Rouler <span className="text-chalk/40">/ admin</span>
          </Link>
          <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} className="hit label-mono">
            {menuOpen ? 'Fermer' : 'Menu'}
            {pending > 0 && !menuOpen && <span className="ml-2 text-[#FFB000]">· {pending}</span>}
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
    </ToastProvider>
  )
}
