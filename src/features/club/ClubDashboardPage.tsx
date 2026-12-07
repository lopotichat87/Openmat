import clsx from 'clsx'
import { AnimatePresence, motion } from 'motion/react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { formatDay, hm, isoDay, upcomingSessions } from '@/lib/sessions'
import type { OpenMat, Registration } from '@/lib/types'
import { useClubData } from './club-context'
import { ago, BeltChip, fullName, KindBadge } from './components/registration-ui'

interface Row {
  om: OpenMat
  id: string
  date: string
  start: string
  end: string
  going: number
  interested: number
}

export function ClubDashboardPage() {
  const { club, openMats, registrations, unseen, error, markSeen } = useClubData()
  const today = isoDay(new Date())

  const active = (registrations ?? []).filter((r) => r.status === 'confirmed')
  const upcoming = active.filter((r) => r.date >= today)

  // prochaines séances des open mats en ligne, avec leurs compteurs
  const sessions = useMemo<Row[]>(() => {
    const rows: Row[] = []
    for (const om of openMats ?? []) {
      if (om.status !== 'published') continue
      for (const s of upcomingSessions(om, { max: 3, days: 21 })) {
        const here = active.filter((r) => r.sessionId === s.id)
        rows.push({
          om,
          id: s.id,
          date: s.date,
          start: s.start,
          end: s.end,
          going: here.filter((r) => r.kind === 'going').length,
          interested: here.filter((r) => r.kind === 'interested').length,
        })
      }
    }
    return rows.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 6)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openMats, registrations])

  const STATS = [
    { label: 'Open mats en ligne', value: (openMats ?? []).filter((o) => o.status === 'published').length, to: '/club/open-mats' },
    { label: 'Inscrits à venir', value: upcoming.filter((r) => r.kind === 'going').length, to: '/club/inscrits', tone: 'text-tatami' },
    { label: 'Intéressés à venir', value: upcoming.filter((r) => r.kind === 'interested').length, to: '/club/inscrits?type=interested', tone: 'text-[#FFB000]' },
    { label: 'Nouveaux', value: unseen.length, to: '/club/inscrits', tone: unseen.length ? 'text-belt' : undefined },
  ]

  const feed = (registrations ?? []).slice(0, 8)
  const loading = !openMats || !registrations

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          <p className="caption-mono text-chalk/50">Espace club</p>
          <h1 className="mt-2 text-balance break-words text-[30px] leading-[1.05] tracking-[-0.03em] sm:text-[40px] sm:leading-none">{club.name}</h1>
        </div>
        <Link
          to="/club/open-mats/nouveau"
          className="group inline-flex items-center gap-2 rounded-tag border border-belt px-5 py-3 label-mono text-belt transition-colors hover:bg-belt/10"
        >
          Ajouter un open mat <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
        </Link>
      </header>

      {Boolean(error) && (
        <p className="rounded-card border border-belt/40 bg-belt/5 p-4 text-[14px] text-belt">
          Impossible de charger toutes les données. Recharge la page ; si ça continue, contacte-nous.
        </p>
      )}

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-card border hairline bg-chalk/15 md:grid-cols-4">
        {STATS.map((s) => (
          <Link key={s.label} to={s.to} className="group bg-carbon p-4 transition-colors hover:bg-graphite sm:p-5">
            <p className="caption-mono text-chalk/50">{s.label}</p>
            <p className={clsx('mt-4 text-[36px] leading-none sm:text-[44px] tracking-[-0.03em]', s.tone)}>{loading ? '··' : String(s.value).padStart(2, '0')}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* prochaines séances */}
        <section className="rounded-card border hairline">
          <div className="flex items-center justify-between border-b hairline px-5 py-4">
            <h2 className="caption-mono text-chalk/60">Prochaines séances</h2>
            <Link to="/club/inscrits" className="hit caption-mono text-chalk/40 hover:text-chalk">
              Tous les inscrits →
            </Link>
          </div>
          {loading ? (
            <p className="p-5 caption-mono text-chalk/35 animate-pulse">Chargement…</p>
          ) : sessions.length === 0 ? (
            <EmptyMats hasMats={(openMats ?? []).length > 0} />
          ) : (
            <ul className="divide-y divide-chalk/10">
              {sessions.map((s) => {
                const cap = s.om.registration?.enabled ? s.om.registration.capacity : 0
                return (
                  <li key={s.id}>
                    <Link
                      to={`/club/inscrits?seance=${encodeURIComponent(s.id)}`}
                      className="grid grid-cols-[76px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 px-4 py-4 transition-colors hover:bg-graphite sm:grid-cols-[84px_minmax(0,1fr)_auto] sm:px-5"
                    >
                      <span className="flex flex-col">
                        <span className="caption-mono text-chalk/45">{formatDay(s.date).split(' ')[0]}</span>
                        <span className="whitespace-nowrap text-[20px] leading-none tracking-[-0.02em] sm:text-[22px]">{formatDay(s.date).split(' ').slice(1).join(' ')}</span>
                      </span>
                      <span className="min-w-0">
                        <span className="line-clamp-2 block text-[16px] leading-snug sm:line-clamp-1">{s.om.title}</span>
                        <span className="caption-mono text-chalk/40">
                          {hm(s.start)}–{hm(s.end)}
                          {!s.om.registration?.enabled && ' · inscriptions désactivées'}
                        </span>
                      </span>
                      <span className="col-start-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 sm:col-start-auto sm:flex-col sm:flex-nowrap sm:items-end">
                        <span className="text-[15px]">
                          <span className="text-tatami">{s.going}</span>
                          {cap > 0 && <span className="text-chalk/35"> / {cap}</span>} <span className="text-chalk/45">inscrits</span>
                        </span>
                        {cap > 0 && (
                          <span className="h-[3px] w-24 overflow-hidden bg-chalk/10">
                            <span className="block h-full bg-tatami" style={{ width: `${Math.min(100, (s.going / cap) * 100)}%` }} />
                          </span>
                        )}
                        {s.interested > 0 && <span className="caption-mono text-[#FFB000]">+{s.interested} intéressés</span>}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* notifications */}
        <section className="rounded-card border hairline">
          <div className="flex items-center justify-between border-b hairline px-5 py-4">
            <h2 className="flex items-center gap-2 caption-mono text-chalk/60">
              Notifications
              {unseen.length > 0 && <span className="rounded-[4px] bg-tatami px-1.5 py-0.5 font-mono text-[11px] text-void">{unseen.length}</span>}
            </h2>
            {unseen.length > 0 && (
              <button type="button" onClick={() => markSeen(unseen.map((r) => r.id))} className="hit caption-mono text-chalk/40 hover:text-chalk">
                Tout marquer comme lu
              </button>
            )}
          </div>
          {feed.length === 0 ? (
            <p className="p-5 text-[15px] text-chalk/45">
              {loading ? 'Chargement…' : 'Les nouvelles inscriptions apparaîtront ici, en direct.'}
            </p>
          ) : (
            <ul className="divide-y divide-chalk/10">
              <AnimatePresence initial={false}>
                {feed.map((r) => (
                  <motion.li
                    key={r.id}
                    layout
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={clsx('flex gap-3 px-4 py-4 sm:px-5', !r.seen && 'bg-tatami/[0.04]')}
                  >
                    <span aria-hidden className={clsx('mt-2 size-[6px] shrink-0', r.seen ? 'bg-chalk/15' : 'bg-tatami')} />
                    <FeedItem r={r} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

function FeedItem({ r }: { r: Registration }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <p className="text-[15px] leading-snug">
        <span className="text-chalk">{fullName(r)}</span>{' '}
        <span className="text-chalk/50">{r.kind === 'going' ? 's’est inscrit·e à' : 'est intéressé·e par'}</span>{' '}
        <span className="text-chalk">{r.openMatTitle}</span>
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="caption-mono text-chalk/45">
          {formatDay(r.date)} · {hm(r.start)}
        </span>
        {r.belt && <BeltChip belt={r.belt} className="!text-[13px] text-chalk/60" />}
        {r.status === 'cancelled' && <KindBadge kind={r.kind} cancelled />}
        <span className="ml-auto caption-mono text-chalk/30">{ago(r.createdAt)}</span>
      </div>
    </div>
  )
}

function EmptyMats({ hasMats }: { hasMats: boolean }) {
  return (
    <div className="flex flex-col items-start gap-4 p-6">
      <p className="text-[18px]">{hasMats ? 'Aucune séance dans les 3 prochaines semaines.' : 'Tu n’as pas encore d’open mat.'}</p>
      <p className="max-w-[420px] text-chalk/50">
        Ajoute ton open mat avec ses créneaux : il apparaît sur le site avec un formulaire d’inscription pour chaque séance.
      </p>
      <Link to="/club/open-mats/nouveau" className="label-mono text-tatami hover:underline">
        Ajouter un open mat →
      </Link>
    </div>
  )
}
