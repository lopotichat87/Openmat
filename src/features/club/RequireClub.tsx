import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { clubLogout, useClubAuth } from '@/lib/club-auth'
import type { Club } from '@/lib/types'
import { clubPreviewEnabled } from './dev-preview'

/**
 * Garde de l'espace club : connexion obligatoire, puis un club validé.
 * En attente ou refusé : un écran dédié (qui bascule tout seul à la validation).
 */
export function RequireClub({ children }: { children: ReactNode }) {
  const { ready, user, club } = useClubAuth()
  const location = useLocation()
  // DEV : aperçu avec données d'exemple, sans compte
  if (clubPreviewEnabled()) return <>{children}</>
  if (!ready)
    return (
      <div className="flex min-h-svh items-center justify-center bg-void">
        <span className="animate-pulse caption-mono text-chalk/40">Chargement de ton espace…</span>
      </div>
    )
  if (!user) return <Navigate to="/club/connexion" replace state={{ from: location.pathname + location.search }} />
  if (!club) return <Navigate to="/club/inscription" replace />
  if (club.status !== 'approved') return <StatusScreen club={club} />
  return <>{children}</>
}

function StatusScreen({ club }: { club: Club }) {
  const pending = club.status === 'pending'
  return (
    <div className="flex min-h-svh items-center justify-center bg-void px-6 text-chalk">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="flex w-full max-w-[560px] flex-col gap-8"
      >
        <span className={pending ? 'caption-mono text-[#FFB000]' : 'caption-mono text-belt'}>
          <span aria-hidden className={pending ? 'mr-2 inline-block size-[6px] animate-pulse bg-current' : 'mr-2 inline-block size-[6px] bg-current'} />
          {pending ? 'Demande en cours de vérification' : 'Demande refusée'}
        </span>
        <h1 className="text-[40px] leading-[1.02] tracking-[-0.03em] md:text-[56px]">
          {pending ? (
            <>
              Merci, <span className="text-tatami">{club.name}</span> est bien inscrit.
            </>
          ) : (
            <>On n’a pas pu valider {club.name}.</>
          )}
        </h1>
        <p className="text-[18px] leading-relaxed text-chalk/60">
          {pending
            ? 'On vérifie chaque club avant d’ouvrir son espace. Cette page s’ouvrira automatiquement dès que ton compte sera validé — inutile de la recharger.'
            : 'Si tu penses que c’est une erreur, écris-nous en indiquant le nom du club et un lien vers sa page officielle.'}
        </p>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border hairline bg-chalk/15 text-[15px]">
          {[
            ['Club', club.name],
            ['Ville', `${club.city} (${club.departmentCode})`],
            ['Responsable', club.contactName],
            ['Envoyée le', new Date(club.createdAt).toLocaleDateString('fr-FR')],
          ].map(([k, v]) => (
            <div key={k} className="bg-carbon p-4">
              <dt className="caption-mono text-chalk/45">{k}</dt>
              <dd className="mt-2 truncate">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-6">
          <Link to="/" className="label-mono text-tatami hover:underline">
            ← Retour au site
          </Link>
          <button type="button" onClick={() => clubLogout()} className="label-mono text-chalk/50 hover:text-chalk">
            Déconnexion
          </button>
        </div>
      </motion.div>
    </div>
  )
}
