import clsx from 'clsx'
import { Link } from 'react-router'
import { OpenMatPoster } from '@/features/open-mats/components/OpenMatPoster'
import { formatSchedule } from '@/lib/labels'
import { isoDay } from '@/lib/sessions'
import { useClubData } from './club-context'

/** `/club/open-mats` : les open mats du club. */
export function ClubOpenMatsPage() {
  const { openMats, registrations } = useClubData()
  const today = isoDay(new Date())

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="caption-mono text-chalk/50">Espace club</p>
          <h1 className="mt-2 text-[40px] leading-none tracking-[-0.03em]">Mes open mats</h1>
        </div>
        <Link
          to="/club/open-mats/nouveau"
          className="group inline-flex items-center gap-2 rounded-tag border border-belt px-5 py-3 label-mono text-belt transition-colors hover:bg-belt/10"
        >
          Ajouter un open mat <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
        </Link>
      </header>

      {!openMats ? (
        <p className="caption-mono text-chalk/35 animate-pulse">Chargement…</p>
      ) : openMats.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-card border border-dashed border-chalk/20 p-8">
          <p className="text-[22px]">Aucun open mat pour l’instant.</p>
          <p className="max-w-[460px] text-chalk/50">
            Crée ton premier open mat : il est publié tout de suite sur le site, avec son billet et son formulaire d’inscription.
          </p>
          <Link to="/club/open-mats/nouveau" className="label-mono text-tatami hover:underline">
            Créer mon open mat →
          </Link>
        </div>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {openMats.map((om) => {
            const regs = (registrations ?? []).filter((r) => r.openMatId === om.id && r.status === 'confirmed' && r.date >= today)
            const online = om.status === 'published'
            return (
              <li key={om.id} className="flex flex-col overflow-hidden rounded-card border hairline bg-carbon">
                <Link to={`/club/open-mats/${om.id}`} className="block">
                  <OpenMatPoster om={om} />
                </Link>
                <div className="flex flex-1 flex-col gap-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[18px] leading-tight">{om.title}</p>
                    <span
                      className={clsx(
                        'shrink-0 rounded-tag border px-2 py-1 caption-mono',
                        online ? 'border-tatami/60 text-tatami' : 'hairline text-chalk/45',
                      )}
                    >
                      {online ? 'En ligne' : 'Masqué'}
                    </span>
                  </div>
                  <p className="caption-mono text-chalk/45">{om.schedules.map(formatSchedule).join(' · ')}</p>
                  <p className="text-[14px] text-chalk/60">
                    {om.registration?.enabled ? (
                      <>
                        <span className="text-tatami">{regs.filter((r) => r.kind === 'going').length}</span> inscrits ·{' '}
                        <span className="text-[#FFB000]">{regs.filter((r) => r.kind === 'interested').length}</span> intéressés à venir
                      </>
                    ) : (
                      'Inscriptions désactivées'
                    )}
                  </p>
                  <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 border-t hairline pt-4">
                    <Link to={`/club/open-mats/${om.id}`} className="label-mono text-chalk hover:text-tatami">
                      Modifier
                    </Link>
                    <Link to={`/club/inscrits?openmat=${om.id}`} className="label-mono text-chalk hover:text-tatami">
                      Inscrits
                    </Link>
                    {online && (
                      <a href={`/open-mats/${om.slug}`} target="_blank" rel="noreferrer" className="label-mono text-chalk/50 hover:text-chalk">
                        Voir ↗
                      </a>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
