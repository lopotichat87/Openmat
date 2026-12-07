import clsx from 'clsx'
import { Select } from '@/components/ui/Select'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useToast } from '@/features/admin/components/toast'
import { formatDay, formatDayLong, hm, isoDay } from '@/lib/sessions'
import { slugify } from '@/lib/slugify'
import type { Registration } from '@/lib/types'
import { useClubData } from './club-context'
import { ago, BeltChip, fullName, KindBadge } from './components/registration-ui'

type Kind = 'going' | 'interested' | 'cancelled'
const TABS: { id: Kind; label: string }[] = [
  { id: 'going', label: 'Inscrits' },
  { id: 'interested', label: 'Intéressés' },
  { id: 'cancelled', label: 'Annulés' },
]

// une cellule qui commence par = + - @ serait exécutée comme formule par Excel (injection CSV)
const csvCell = (v: unknown) => {
  const s = String(v ?? '')
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
  return `"${safe.replace(/"/g, '""')}"`
}

function exportCsv(rows: Registration[], name: string) {
  const head = ['Séance', 'Heure', 'Open mat', 'Type', 'Prénom', 'Nom', 'E-mail', 'Téléphone', 'Ceinture', 'Réponse', 'Statut', 'Inscrit le']
  const lines = rows.map((r) =>
    [r.date, r.start, r.openMatTitle, r.kind === 'going' ? 'Inscrit' : 'Intéressé', r.firstName, r.lastName, r.email, r.phone, r.belt, r.answer, r.status === 'cancelled' ? 'Annulé' : 'Confirmé', new Date(r.createdAt).toLocaleString('fr-FR')]
      .map(csvCell)
      .join(';'),
  )
  // BOM : Excel ouvre le fichier avec les accents
  const blob = new Blob(['﻿' + [head.map(csvCell).join(';'), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${name}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

/** `/club/inscrits` : qui vient, séance par séance. */
export function ClubRegistrationsPage() {
  const { club, openMats, registrations, unseen, markSeen, setStatus: setRegistrationStatus } = useClubData()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const kind = (params.get('type') as Kind) || 'going'
  const openMatId = params.get('openmat') ?? ''
  const sessionId = params.get('seance') ?? ''
  const [past, setPast] = useState(false)
  const [q, setQ] = useState('')
  const today = isoDay(new Date())

  const setParam = (k: string, v: string) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    if (k === 'openmat') next.delete('seance')
    setParams(next, { replace: true })
  }

  // les nouvelles inscriptions affichées passent en « vues » après un court instant
  useEffect(() => {
    if (!unseen.length) return
    const t = setTimeout(() => markSeen(unseen.map((r) => r.id)).catch(() => {}), 2500)
    return () => clearTimeout(t)
  }, [unseen])

  const scoped = useMemo(
    () =>
      (registrations ?? []).filter(
        (r) =>
          (!openMatId || r.openMatId === openMatId) &&
          (!sessionId || r.sessionId === sessionId) &&
          (sessionId || past ? true : r.date >= today),
      ),
    [registrations, openMatId, sessionId, past, today],
  )

  const counts = {
    going: scoped.filter((r) => r.kind === 'going' && r.status === 'confirmed').length,
    interested: scoped.filter((r) => r.kind === 'interested' && r.status === 'confirmed').length,
    cancelled: scoped.filter((r) => r.status === 'cancelled').length,
  }

  const rows = useMemo(() => {
    const needle = slugify(q)
    return scoped
      .filter((r) => (kind === 'cancelled' ? r.status === 'cancelled' : r.status === 'confirmed' && r.kind === kind))
      .filter((r) => !needle || slugify(`${fullName(r)} ${r.email} ${r.phone ?? ''}`).includes(needle))
      .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start) || a.createdAt.localeCompare(b.createdAt))
  }, [scoped, kind, q])

  // regroupement par séance
  const groups = useMemo(() => {
    const m = new Map<string, Registration[]>()
    for (const r of rows) m.set(r.sessionId, [...(m.get(r.sessionId) ?? []), r])
    return [...m.entries()]
  }, [rows])

  // séances qui ont des inscrits, pour le filtre
  const sessionOptions = useMemo(() => {
    const m = new Map<string, Registration>()
    for (const r of registrations ?? []) if ((!openMatId || r.openMatId === openMatId) && (past || r.date >= today)) m.set(r.sessionId, r)
    return [...m.values()].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  }, [registrations, openMatId, past, today])

  const toggle = async (r: Registration) => {
    const next = r.status === 'cancelled' ? 'confirmed' : 'cancelled'
    try {
      await setRegistrationStatus(r, next)
      toast(next === 'cancelled' ? `Inscription de ${r.firstName} annulée` : `Inscription de ${r.firstName} rétablie`, {
        label: 'Annuler',
        run: () => setRegistrationStatus({ ...r, status: next }, r.status),
      })
    } catch {
      toast('Action impossible, réessaie.')
    }
  }

  const sel = 'h-11 min-w-0 max-w-full rounded-tag border hairline bg-void px-3 text-[15px] text-chalk outline-none focus:border-tatami/70'
  const fresh = new Set(unseen.map((r) => r.id))

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="caption-mono text-chalk/50">Espace club</p>
          <h1 className="mt-2 text-[40px] leading-none tracking-[-0.03em]">Inscrits</h1>
        </div>
        <button
          type="button"
          disabled={!rows.length}
          onClick={() => exportCsv(rows, `inscrits-${slugify(club.name)}-${today}`)}
          className="rounded-tag border border-chalk/30 px-4 py-3 label-mono text-chalk transition-colors hover:bg-slate disabled:opacity-40"
        >
          Exporter (CSV)
        </button>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-[260px]">
          <Select
            tone="void"
            aria-label="Open mat"
            value={openMatId}
            onChange={(v) => setParam('openmat', v)}
            options={[{ value: '', label: 'Tous mes open mats' }, ...(openMats ?? []).map((om) => ({ value: om.id, label: om.title }))]}
          />
        </div>
        <div className="w-full sm:w-[300px]">
          <Select
            tone="void"
            aria-label="Séance"
            value={sessionId}
            onChange={(v) => setParam('seance', v)}
            options={[
              { value: '', label: 'Toutes les séances' },
              ...sessionOptions.map((r) => ({
                value: r.sessionId,
                label: `${formatDay(r.date)} · ${hm(r.start)}${openMatId ? '' : ` — ${r.openMatTitle}`}`,
              })),
            ]}
          />
        </div>
        <label className="flex min-h-11 items-center gap-2 caption-mono text-chalk/55">
          <input type="checkbox" checked={past} onChange={(e) => setPast(e.target.checked)} className="accent-[#c6f432]" />
          Séances passées
        </label>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Rechercher un nom, un e-mail…"
          className={clsx(sel, 'w-full md:ml-auto md:w-[280px]')}
          aria-label="Rechercher"
        />
      </div>

      <div role="tablist" className="-mx-5 flex gap-1 overflow-x-auto border-b hairline px-5 [scrollbar-width:none] md:mx-0 md:px-0">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={kind === t.id}
            type="button"
            onClick={() => setParam('type', t.id === 'going' ? '' : t.id)}
            className={clsx(
              '-mb-px flex shrink-0 items-center gap-2 whitespace-nowrap border-b px-4 py-3 label-mono transition-colors',
              kind === t.id ? 'border-tatami text-chalk' : 'border-transparent text-chalk/45 hover:text-chalk',
            )}
          >
            {t.label}
            <span className="font-mono text-[11px] text-chalk/40">{counts[t.id]}</span>
          </button>
        ))}
      </div>

      {!registrations ? (
        <p className="caption-mono text-chalk/35 animate-pulse">Chargement…</p>
      ) : groups.length === 0 ? (
        <div className="rounded-card border border-dashed border-chalk/20 p-8 text-chalk/55">
          {kind === 'cancelled'
            ? 'Aucune inscription annulée.'
            : 'Personne pour l’instant. Les inscriptions arrivent ici en direct dès qu’un pratiquant remplit le formulaire de ton open mat.'}
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {groups.map(([sid, list]) => {
            const first = list[0]
            const om = openMats?.find((o) => o.id === first.openMatId)
            const cap = om?.registration?.capacity ?? 0
            const going = (registrations ?? []).filter((r) => r.sessionId === sid && r.kind === 'going' && r.status === 'confirmed').length
            return (
              <section key={sid} className="overflow-hidden rounded-card border hairline">
                <div className="flex flex-wrap items-baseline justify-between gap-3 border-b hairline bg-carbon px-4 py-4 sm:px-5">
                  <div className="min-w-0">
                    <p className="text-[20px] capitalize leading-tight tracking-[-0.01em]">
                      {formatDayLong(first.date)} · {hm(first.start)}
                    </p>
                    <p className="caption-mono text-chalk/45">{first.openMatTitle}</p>
                  </div>
                  <p className="caption-mono text-chalk/60">
                    {kind === 'going' && cap > 0 ? `${going} / ${cap} places` : `${list.length} ${kind === 'interested' ? 'intéressé' : 'personne'}${list.length > 1 ? 's' : ''}`}
                  </p>
                </div>
                {/* téléphone : une carte par personne */}
                <ul className="divide-y divide-chalk/10 md:hidden">
                  {list.map((r) => (
                    <li key={r.id} className={clsx('flex flex-col gap-2 px-4 py-4', fresh.has(r.id) && 'bg-tatami/[0.06]')}>
                      <div className="flex items-start justify-between gap-3">
                        <p className="flex min-w-0 flex-wrap items-center gap-2 text-[16px] leading-snug">
                          {fresh.has(r.id) && <span className="rounded-[3px] bg-tatami px-1 font-mono text-[10px] text-void">NEW</span>}
                          <span className="break-words">{fullName(r)}</span>
                        </p>
                        <span className="shrink-0 caption-mono text-chalk/40">{ago(r.createdAt)}</span>
                      </div>
                      <a href={`mailto:${r.email}`} className="break-all text-[15px] text-chalk/75 hover:text-tatami">
                        {r.email}
                      </a>
                      {(r.phone || r.belt || kind === 'cancelled') && (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                          {r.phone && (
                            <a href={`tel:${r.phone}`} className="hit caption-mono text-chalk/55 hover:text-chalk">
                              {r.phone}
                            </a>
                          )}
                          {r.belt && <BeltChip belt={r.belt} />}
                          {kind === 'cancelled' && <KindBadge kind={r.kind} />}
                        </div>
                      )}
                      {r.answer && <p className="text-[14px] leading-snug text-chalk/60">« {r.answer} »</p>}
                      <button
                        type="button"
                        onClick={() => toggle(r)}
                        className={clsx(
                          'mt-1 h-10 self-start rounded-tag border px-4 caption-mono transition-colors',
                          r.status === 'cancelled' ? 'border-tatami/40 text-tatami' : 'border-belt/30 text-belt/80 hover:text-belt',
                        )}
                      >
                        {r.status === 'cancelled' ? 'Rétablir' : 'Annuler l’inscription'}
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[720px] text-left text-[15px]">
                    <thead>
                      <tr className="caption-mono text-chalk/40">
                        <th className="px-5 py-3 font-normal">Nom</th>
                        <th className="px-3 py-3 font-normal">Contact</th>
                        <th className="px-3 py-3 font-normal">Ceinture</th>
                        <th className="px-3 py-3 font-normal">Réponse</th>
                        <th className="px-3 py-3 font-normal">Reçu</th>
                        <th className="px-5 py-3" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-chalk/10">
                      {list.map((r) => (
                        <tr key={r.id} className={clsx('transition-colors', fresh.has(r.id) && 'bg-tatami/[0.06]')}>
                          <td className="px-5 py-3">
                            <span className="flex items-center gap-2">
                              {fresh.has(r.id) && <span className="rounded-[3px] bg-tatami px-1 font-mono text-[10px] text-void">NEW</span>}
                              {fullName(r)}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <a href={`mailto:${r.email}`} className="block text-chalk/80 hover:text-tatami">
                              {r.email}
                            </a>
                            {r.phone && (
                              <a href={`tel:${r.phone}`} className="caption-mono text-chalk/45 hover:text-chalk">
                                {r.phone}
                              </a>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <BeltChip belt={r.belt} />
                          </td>
                          <td className="max-w-[220px] px-3 py-3 text-chalk/60">{r.answer ?? <span className="text-chalk/25">—</span>}</td>
                          <td className="px-3 py-3 caption-mono text-chalk/40">{ago(r.createdAt)}</td>
                          <td className="px-5 py-3 text-right">
                            {kind === 'cancelled' && <KindBadge kind={r.kind} />}
                            <button
                              type="button"
                              onClick={() => toggle(r)}
                              className={clsx('hit ml-3 caption-mono', r.status === 'cancelled' ? 'text-tatami' : 'text-belt/70 hover:text-belt')}
                            >
                              {r.status === 'cancelled' ? 'Rétablir' : 'Annuler'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
