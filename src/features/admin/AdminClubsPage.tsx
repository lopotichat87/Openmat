import clsx from 'clsx'
import { safeUrl } from '@/lib/security'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { getDepartment } from '@/data/geo/france'
import { deleteClub, setClubStatus, watchClubs } from '@/lib/club-repository'
import type { Club, ClubStatus } from '@/lib/types'
import { ConfirmDialog } from './components/ConfirmDialog'
import { useToast } from './components/toast'

const TABS: { id: ClubStatus; label: string }[] = [
  { id: 'pending', label: 'À valider' },
  { id: 'approved', label: 'Validés' },
  { id: 'rejected', label: 'Refusés' },
]

const TONE: Record<ClubStatus, string> = {
  pending: 'border-[#FFB000]/60 text-[#FFB000]',
  approved: 'border-tatami/60 text-tatami',
  rejected: 'border-belt/50 text-belt/80',
}
const LABEL: Record<ClubStatus, string> = { pending: 'À valider', approved: 'Validé', rejected: 'Refusé' }

const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Hook partagé : liste des clubs en direct (badge du menu + page). */
export function useClubs() {
  const [clubs, setClubs] = useState<Club[]>()
  const [error, setError] = useState<unknown>(null)
  useEffect(() => watchClubs(setClubs, setError), [])
  return { clubs, error }
}

/** `/admin/clubs` : demandes de comptes club, à valider une par une. */
export function AdminClubsPage() {
  const { clubs, error } = useClubs()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('statut') as ClubStatus) || 'pending'
  const [toDelete, setToDelete] = useState<Club | null>(null)

  const rows = useMemo(() => (clubs ?? []).filter((c) => c.status === tab), [clubs, tab])
  const count = (s: ClubStatus) => (clubs ?? []).filter((c) => c.status === s).length

  const change = async (c: Club, status: ClubStatus) => {
    try {
      await setClubStatus(c.uid, status)
      toast(status === 'approved' ? `${c.name} validé : son espace est ouvert` : status === 'rejected' ? `${c.name} refusé` : `${c.name} remis en attente`, {
        label: 'Annuler',
        run: () => setClubStatus(c.uid, c.status),
      })
    } catch {
      toast('Action impossible : vérifie tes droits admin')
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <header>
        <p className="caption-mono text-chalk/50">Back-office</p>
        <h1 className="mt-2 text-[40px] leading-none tracking-[-0.03em]">Clubs</h1>
        <p className="mt-3 max-w-[560px] text-chalk/55">
          Chaque club s’inscrit depuis /club/inscription. Une fois validé, il publie ses open mats et voit ses inscrits ; il bascule
          automatiquement dans son espace.
        </p>
      </header>

      {Boolean(error) && (
        <p className="rounded-card border border-belt/40 bg-belt/5 p-4 text-[14px] text-belt">Impossible de charger les clubs (droits admin ?).</p>
      )}

      <div role="tablist" className="-mx-5 flex gap-1 overflow-x-auto border-b hairline px-5 [scrollbar-width:none] md:mx-0 md:px-0">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setParams(t.id === 'pending' ? {} : { statut: t.id }, { replace: true })}
            className={clsx(
              '-mb-px flex shrink-0 items-center gap-2 whitespace-nowrap border-b px-4 py-3 label-mono transition-colors',
              tab === t.id ? 'border-tatami text-chalk' : 'border-transparent text-chalk/45 hover:text-chalk',
            )}
          >
            {t.label}
            <span className={clsx('font-mono text-[11px]', t.id === 'pending' && count('pending') ? 'text-[#FFB000]' : 'text-chalk/40')}>
              {clubs ? count(t.id) : '·'}
            </span>
          </button>
        ))}
      </div>

      {!clubs ? (
        <p className="caption-mono text-chalk/35 animate-pulse">Chargement…</p>
      ) : rows.length === 0 ? (
        <p className="rounded-card border border-dashed border-chalk/20 p-8 text-chalk/50">
          {tab === 'pending' ? 'Aucune demande en attente.' : 'Aucun club ici.'}
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          <AnimatePresence initial={false}>
            {rows.map((c) => (
              <motion.li
                key={c.uid}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="grid gap-5 rounded-card border hairline bg-carbon p-5 md:grid-cols-[1fr_auto]"
              >
                <div className="flex min-w-0 flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-[22px] leading-tight tracking-[-0.01em]">{c.name}</p>
                    <span className={clsx('rounded-tag border px-2 py-1 caption-mono', TONE[c.status])}>{LABEL[c.status]}</span>
                  </div>
                  <p className="caption-mono text-chalk/45">
                    {c.city} · {c.departmentCode} {getDepartment(c.departmentCode)?.name} · demande du {dateFmt.format(new Date(c.createdAt))}
                  </p>
                  <dl className="grid gap-x-8 gap-y-2 text-[14px] sm:grid-cols-2">
                    <div className="flex gap-2">
                      <dt className="text-chalk/40">Responsable</dt>
                      <dd>{c.contactName}</dd>
                    </div>
                    <div className="flex min-w-0 gap-2">
                      <dt className="text-chalk/40">E-mail</dt>
                      <dd className="truncate">
                        <a href={`mailto:${c.email}`} className="text-tatami hover:underline">
                          {c.email}
                        </a>
                      </dd>
                    </div>
                    {c.phone && (
                      <div className="flex gap-2">
                        <dt className="text-chalk/40">Tél.</dt>
                        <dd>{c.phone}</dd>
                      </div>
                    )}
                    {c.instagram && (
                      <div className="flex gap-2">
                        <dt className="text-chalk/40">Instagram</dt>
                        <dd>{c.instagram}</dd>
                      </div>
                    )}
                    {safeUrl(c.website) && (
                      <div className="flex min-w-0 gap-2 sm:col-span-2">
                        <dt className="text-chalk/40">Site</dt>
                        <dd className="truncate">
                          <a href={safeUrl(c.website)} target="_blank" rel="noopener noreferrer nofollow" className="hover:text-tatami">
                            {c.website} ↗
                          </a>
                        </dd>
                      </div>
                    )}
                  </dl>
                  {c.message && <p className="border-l-2 border-chalk/15 pl-3 text-[14px] text-chalk/60">« {c.message} »</p>}
                </div>

                <div className="flex flex-wrap items-start gap-2 md:flex-col md:items-stretch">
                  {c.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => change(c, 'approved')}
                      className="rounded-tag bg-tatami px-4 py-2.5 label-mono text-void transition-colors hover:bg-tatami/90"
                    >
                      Valider
                    </button>
                  )}
                  {c.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => change(c, 'rejected')}
                      className="rounded-tag border border-belt/60 px-4 py-2.5 label-mono text-belt transition-colors hover:bg-belt/10"
                    >
                      {c.status === 'approved' ? 'Suspendre' : 'Refuser'}
                    </button>
                  )}
                  {c.status !== 'pending' && (
                    <button type="button" onClick={() => setToDelete(c)} className="px-2 py-2 caption-mono text-chalk/40 hover:text-belt">
                      Supprimer la fiche
                    </button>
                  )}
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title={`Supprimer la fiche de « ${toDelete?.name} » ?`}
        confirmLabel="Supprimer"
        danger
        onConfirm={async () => {
          const c = toDelete!
          setToDelete(null)
          await deleteClub(c.uid)
          toast(`Fiche de ${c.name} supprimée`)
        }}
        onCancel={() => setToDelete(null)}
      >
        Le compte de connexion reste dans Firebase Authentication, mais il n’a plus de club : il devra refaire une demande. Ses open mats
        restent en ligne (tu peux les archiver depuis le tableau de bord).
      </ConfirmDialog>
    </div>
  )
}
