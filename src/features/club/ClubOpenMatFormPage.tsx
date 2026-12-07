import { OpenMatEditor } from '@/features/admin/OpenMatEditor'
import { DEFAULT_REGISTRATION } from '@/lib/sessions'
import { useClubData } from './club-context'

/** `/club/open-mats/nouveau` et `/club/open-mats/:id` : même éditeur que l'admin. */
export function ClubOpenMatFormPage() {
  const { club, repo } = useClubData()
  return (
    <OpenMatEditor
      repo={repo}
      basePath="/club"
      listPath="/club/open-mats"
      listLabel="Mes open mats"
      mode="club"
      defaults={{
        club: club.name,
        city: club.city,
        departmentCode: club.departmentCode,
        contact: { website: club.website, instagram: club.instagram },
        registration: { ...DEFAULT_REGISTRATION, enabled: true },
      }}
    />
  )
}
