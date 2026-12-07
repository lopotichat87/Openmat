import clsx from 'clsx'
import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { OpenMatPoster } from '@/features/open-mats/components/OpenMatPoster'
import { getDepartment } from '@/data/geo/france'
import { useAsync } from '@/hooks/use-async'
import { useStoreVersion } from '@/hooks/use-store-version'
import { adminRepository } from '@/lib/admin-repository'
import { ATTIRE_LABEL, formatPrice } from '@/lib/labels'
import { slugify } from '@/lib/slugify'
import type { OpenMat, OpenMatStatus } from '@/lib/types'
import { ConfirmDialog } from './components/ConfirmDialog'
import { STATUS_LABEL, StatusBadge } from './components/StatusBadge'
import { useToast } from './components/toast'

type Tab = OpenMatStatus | 'all'
const TABS: { id: Tab; label: string }[] = [
  { id: 'pending', label: 'À valider' },
  { id: 'published', label: 'Publiés' },
  { id: 'archived', label: 'Archivés' },
  { id: 'all', label: 'Tous' },
]

const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const fmtDate = (iso?: string) => (iso ? dateFmt.format(new Date(iso)) : '—')

export function AdminDashboardPage() {
  const version = useStoreVersion()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('statut') as Tab) || 'all'
  const [q, setQ] = useState('')
  const [toDelete, setToDelete] = useState<OpenMat | null>(null)
  const [bulk, setBulk] = useState(false)

  const { data: counts } = useAsync(() => adminRepository.counts(), [version])
  const { data: list, error } = useAsync(() => adminRepository.list(tab), [version, tab])
  const [importing, setImporting] = useState(false)

  const importSeed = async () => {
    if (!adminRepository.importSeed) return
    setImporting(true)
    try {
      const n = await adminRepository.importSeed()
      toast(`${n} open mats de démonstration importés`)
    } catch {
      toast('Import impossible : vérifie tes droits admin')
    } finally {
      setImporting(false)
    }
  }

  const rows = useMemo(() => {
    const needle = slugify(q)
    if (!needle) return list ?? []
    return (list ?? []).filter((o) => slugify(`${o.club} ${o.title} ${o.city} ${o.departmentCode}`).includes(needle))
  }, [list, q])

  const setTab = (t: Tab) => {
    const next = new URLSearchParams(params)
    if (t === 'all') next.delete('statut')
    else next.set('statut', t)
    setParams(next, { replace: true })
  }

  /** Change le statut, avec un bouton « Annuler » dans la notification. */
  const changeStatus = async (om: OpenMat, status: OpenMatStatus, message: string) => {
    const prev = om.status
    await adminRepository.setStatus(om.id, status)
    toast(message, { label: 'Annuler', run: () => adminRepository.setStatus(om.id, prev) })
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    const om = toDelete
    setToDelete(null)
    await adminRepository.remove(om.id)
    toast(`« ${om.club} » supprimé`, { label: 'Annuler', run: () => adminRepository.restore(om) })
  }

  const validateAll = async () => {
    setBulk(false)
    const pending = await adminRepository.list('pending')
    await Promise.all(pending.map((o) => adminRepository.setStatus(o.id, 'published')))
    toast(`${pending.length} open mat${pending.length > 1 ? 's' : ''} publié${pending.length > 1 ? 's' : ''}`, {
      label: 'Annuler',
      run: () => pending.forEach((o) => adminRepository.setStatus(o.id, 'pending')),
    })
  }

  const STATS: { id: Tab; label: string; tone: string }[] = [
    { id: 'pending', label: 'À valider', tone: 'text-[#FFB000]' },
    { id: 'published', label: 'Publiés', tone: 'text-tatami' },
    { id: 'archived', label: 'Archivés', tone: 'text-chalk/60' },
    { id: 'all', label: 'Au total', tone: 'text-chalk' },
  ]

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="caption-mono text-chalk/50">Back-office</p>
          <h1 className="mt-2 text-[40px] leading-none tracking-[-0.03em]">Tableau de bord</h1>
        </div>
        <Link
          to="/admin/open-mats/nouveau"
          className="group inline-flex items-center gap-2 rounded-tag border border-belt px-5 py-3 label-mono text-belt transition-colors hover:bg-belt/10"
        >
          Ajouter un open mat <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
        </Link>
      </header>

      {/* chiffres */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-card border hairline bg-chalk/15 md:grid-cols-4">
        {STATS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setTab(s.id)}
            className={clsx('flex flex-col gap-6 p-5 text-left transition-colors', tab === s.id ? 'bg-graphite' : 'bg-void hover:bg-carbon')}
          >
            <span className="caption-mono text-chalk/50">{s.label}</span>
            <span className={clsx('text-[44px] leading-none tracking-[-0.04em]', s.tone)}>
              {counts ? String(counts[s.id]).padStart(2, '0') : '··'}
            </span>
          </button>
        ))}
      </div>

      {/* onglets + recherche */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div role="tablist" aria-label="Statut" className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={clsx(
                'rounded-tag border px-3 py-2 label-mono transition-colors',
                tab === t.id ? 'border-chalk bg-chalk text-void' : 'hairline text-chalk/65 hover:text-chalk',
              )}
            >
              {t.label}
              {counts && <span className="ml-2 opacity-60">{counts[t.id]}</span>}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {tab === 'pending' && (counts?.pending ?? 0) > 1 && (
            <button type="button" onClick={() => setBulk(true)} className="shrink-0 label-mono text-tatami hover:underline">
              Tout valider
            </button>
          )}
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher un club, une ville…"
            className="h-11 w-full rounded-tag border hairline bg-carbon px-4 text-[15px] outline-none placeholder:text-chalk/30 focus:border-tatami/60 md:w-[280px]"
          />
        </div>
      </div>

      {/* liste */}
      <ul className="flex flex-col gap-3">
        <AnimatePresence initial={false}>
          {rows.map((om) => (
            <Row
              key={om.id}
              om={om}
              onPublish={() => changeStatus(om, 'published', `« ${om.club} » est en ligne`)}
              onArchive={() =>
                changeStatus(om, 'archived', om.status === 'pending' ? `Proposition « ${om.club} » refusée` : `« ${om.club} » archivé`)
              }
              onDelete={() => setToDelete(om)}
            />
          ))}
        </AnimatePresence>
      </ul>
      {error != null && (
        <p role="alert" className="rounded-card border border-belt/40 p-5 text-belt">
          Impossible de charger les open mats ({(error as { code?: string }).code ?? 'erreur'}). Vérifie que ton compte a bien les droits admin.
        </p>
      )}

      {counts?.all === 0 && adminRepository.importSeed && (
        <div className="flex flex-col items-start gap-4 rounded-card border border-dashed border-tatami/40 p-6">
          <p className="text-[20px]">La base est vide.</p>
          <p className="text-chalk/55">Importe les 20 open mats de démonstration pour voir le site rempli, ou ajoute les tiens.</p>
          <button
            type="button"
            onClick={importSeed}
            disabled={importing}
            className="rounded-tag bg-tatami px-4 py-2.5 label-mono text-void hover:bg-tatami/90 disabled:opacity-50"
          >
            {importing ? 'Import…' : 'Importer les données de démo'}
          </button>
        </div>
      )}

      {list && rows.length === 0 && counts?.all !== 0 && (
        <div className="flex flex-col items-center gap-3 rounded-card border border-dashed hairline py-16 text-center">
          <p className="text-[20px]">{tab === 'pending' && !q ? 'Rien à valider 🤙' : 'Aucun résultat'}</p>
          <p className="text-chalk/50">
            {tab === 'pending' && !q
              ? 'Aucun open mat en attente.'
              : `Aucun open mat ${tab !== 'all' ? STATUS_LABEL[tab as OpenMatStatus].toLowerCase() : ''} ne correspond.`}
          </p>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title={`Supprimer « ${toDelete?.club} » ?`}
        confirmLabel="Supprimer"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        L’open mat disparaît du site et du back-office. Pour seulement le retirer du site, archive-le plutôt.
      </ConfirmDialog>
      <ConfirmDialog
        open={bulk}
        title={`Publier les ${counts?.pending} propositions ?`}
        confirmLabel="Tout publier"
        onConfirm={validateAll}
        onCancel={() => setBulk(false)}
      >
        Elles apparaîtront tout de suite dans l’annuaire public.
      </ConfirmDialog>
    </div>
  )
}

function Row({ om, onPublish, onArchive, onDelete }: { om: OpenMat; onPublish: () => void; onArchive: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(om.status === 'pending')
  const dept = getDepartment(om.departmentCode)
  const btn = 'rounded-tag px-3 py-2 label-mono transition-colors'

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={clsx('overflow-hidden rounded-card border bg-carbon', om.status === 'pending' ? 'border-[#FFB000]/30' : 'hairline')}
    >
      <div className="flex flex-col gap-5 p-4 md:flex-row md:items-center">
        <Link to={`/admin/open-mats/${om.id}`} className="w-full shrink-0 overflow-hidden rounded-[10px] md:w-[150px]">
          <OpenMatPoster om={om} />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={om.status} />
            <span className="caption-mono text-chalk/35">
              N° {om.id} · modifié {fmtDate(om.updatedAt)}
            </span>
          </div>
          <Link to={`/admin/open-mats/${om.id}`} className="mt-3 block truncate text-[22px] leading-tight tracking-[-0.02em] hover:text-tatami">
            {om.club}
          </Link>
          <p className="mt-1 truncate text-chalk/55">
            {om.title} · {om.city} {dept ? `(${dept.code})` : ''} · {om.schedules.map((s) => `${s.day} ${s.start}`).join(', ')} ·{' '}
            {ATTIRE_LABEL[om.attire]} · {formatPrice(om.price)}
          </p>
          {om.submission && (
            <button type="button" onClick={() => setOpen((o) => !o)} className="mt-2 caption-mono text-chalk/45 hover:text-chalk">
              {open ? '− Masquer' : '+ Voir'} la proposition
            </button>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5 md:justify-end">
          {om.status === 'pending' && (
            <>
              <button type="button" onClick={onPublish} className={clsx(btn, 'bg-tatami text-void hover:bg-tatami/90')}>
                Valider
              </button>
              <button type="button" onClick={onArchive} className={clsx(btn, 'border hairline text-chalk/70 hover:text-chalk')}>
                Refuser
              </button>
            </>
          )}
          {om.status === 'published' && (
            <>
              <a href={`/open-mats/${om.slug}`} target="_blank" rel="noreferrer" className={clsx(btn, 'text-chalk/60 hover:text-chalk')}>
                Voir ↗
              </a>
              <button type="button" onClick={onArchive} className={clsx(btn, 'border hairline text-chalk/70 hover:text-chalk')}>
                Archiver
              </button>
            </>
          )}
          {om.status === 'archived' && (
            <button type="button" onClick={onPublish} className={clsx(btn, 'border border-tatami/50 text-tatami hover:bg-tatami/10')}>
              Republier
            </button>
          )}
          <Link to={`/admin/open-mats/${om.id}`} className={clsx(btn, 'border hairline text-chalk/70 hover:text-chalk')}>
            Modifier
          </Link>
          <button type="button" onClick={onDelete} aria-label={`Supprimer ${om.club}`} className={clsx(btn, 'text-belt/80 hover:text-belt')}>
            Supprimer
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open && om.submission && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <dl className="grid gap-4 border-t hairline px-4 py-4 text-[14px] md:grid-cols-[repeat(3,minmax(0,1fr))_2fr]">
              <div>
                <dt className="caption-mono text-chalk/40">Proposé le</dt>
                <dd className="mt-1">{fmtDate(om.submission.submittedAt)}</dd>
              </div>
              <div>
                <dt className="caption-mono text-chalk/40">Contact</dt>
                <dd className="mt-1 truncate">
                  {om.submission.email ? (
                    <a href={`mailto:${om.submission.email}`} className="text-tatami hover:underline">
                      {om.submission.email}
                    </a>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div>
                <dt className="caption-mono text-chalk/40">Lien</dt>
                <dd className="mt-1 truncate">{om.submission.link || '—'}</dd>
              </div>
              <div>
                <dt className="caption-mono text-chalk/40">Infos</dt>
                <dd className="mt-1 text-chalk/75">{om.submission.notes || '—'}</dd>
              </div>
            </dl>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  )
}
