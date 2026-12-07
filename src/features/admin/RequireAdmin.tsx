import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAdminSession, useAuthReady } from '@/lib/auth'

/** Garde des pages admin : sans session, renvoie vers la connexion (et revient ensuite). */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const ready = useAuthReady()
  const session = useAdminSession()
  const location = useLocation()
  if (!ready)
    return (
      <div className="flex min-h-svh items-center justify-center bg-void">
        <span className="caption-mono text-chalk/40 animate-pulse">Vérification de la session…</span>
      </div>
    )
  if (!session) return <Navigate to="/admin/connexion" replace state={{ from: location.pathname + location.search }} />
  return <>{children}</>
}
