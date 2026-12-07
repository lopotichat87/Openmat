import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAsync } from '@/hooks/use-async'
import { useStoreVersion } from '@/hooks/use-store-version'
import { useClubAuth } from '@/lib/club-auth'
import { clubOpenMats, markSeen, setRegistrationStatus, watchClubRegistrations } from '@/lib/club-repository'
import { formatDay, hm } from '@/lib/sessions'
import type { Club, OpenMat, Registration } from '@/lib/types'
import { useToast } from '@/features/admin/components/toast'
import { clubPreviewEnabled, PREVIEW_CLUB, PREVIEW_MATS, PREVIEW_REGISTRATIONS, previewRepo } from './dev-preview'

interface ClubData {
  club: Club
  repo: ReturnType<typeof clubOpenMats>
  openMats: OpenMat[] | undefined
  registrations: Registration[] | undefined
  /** Inscriptions pas encore vues : les notifications. */
  unseen: Registration[]
  error: unknown
  markSeen: (ids: string[]) => Promise<void>
  setStatus: (r: Registration, status: Registration['status']) => Promise<void>
}

const Ctx = createContext<ClubData | null>(null)

/** Données partagées par les pages de l'espace club, avec inscrits en direct. */
export function ClubDataProvider({ children }: { children: ReactNode }) {
  return clubPreviewEnabled() ? <PreviewProvider>{children}</PreviewProvider> : <LiveProvider>{children}</LiveProvider>
}

function LiveProvider({ children }: { children: ReactNode }) {
  const { club } = useClubAuth()
  const toast = useToast()
  const version = useStoreVersion()
  const uid = club!.uid
  const repo = useMemo(() => clubOpenMats(uid), [uid])
  const { data: openMats, error } = useAsync(() => repo.list(), [repo, version])
  const [registrations, setRegistrations] = useState<Registration[]>()
  const [regError, setRegError] = useState<unknown>(null)

  useEffect(
    () =>
      watchClubRegistrations(
        uid,
        setRegistrations,
        (added) => {
          const r = added[0]
          const who = added.length > 1 ? `${added.length} nouvelles inscriptions` : `${r.firstName} ${r.kind === 'going' ? 'vient' : 'est intéressé·e'}`
          toast(`${who} · ${formatDay(r.date)} ${hm(r.start)}`)
        },
        setRegError,
      ),
    [uid, toast],
  )

  const unseen = useMemo(() => (registrations ?? []).filter((r) => !r.seen), [registrations])

  // nombre de notifications dans l'onglet du navigateur
  useEffect(() => {
    document.title = `${unseen.length ? `(${unseen.length}) ` : ''}Espace club — ${club!.name}`
  }, [unseen.length, club])

  return (
    <Ctx.Provider value={{ club: club!, repo, openMats, registrations, unseen, error: error ?? regError, markSeen, setStatus: setRegistrationStatus }}>
      {children}
    </Ctx.Provider>
  )
}

/** DEV : données d'exemple en mémoire (voir dev-preview.ts). */
function PreviewProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0)
  const [mats] = useState(() => structuredClone(PREVIEW_MATS))
  const [registrations, setRegistrations] = useState(() => structuredClone(PREVIEW_REGISTRATIONS))
  const repo = useMemo(() => previewRepo(mats, () => setVersion((v) => v + 1)), [mats]) as unknown as ReturnType<typeof clubOpenMats>
  // nouvelle référence à chaque modification, pour que les pages se mettent à jour
  const openMats = useMemo(() => [...mats], [mats, version])
  const unseen = useMemo(() => registrations.filter((r) => !r.seen), [registrations])
  const value: ClubData = {
    club: PREVIEW_CLUB,
    repo,
    openMats,
    registrations,
    unseen,
    error: null,
    markSeen: async (ids) => setRegistrations((list) => list.map((r) => (ids.includes(r.id) ? { ...r, seen: true } : r))),
    setStatus: async (reg, status) => setRegistrations((list) => list.map((r) => (r.id === reg.id ? { ...r, status, seen: true } : r))),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useClubData() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useClubData hors de ClubDataProvider')
  return v
}
