import { adminRepository } from '@/lib/admin-repository'
import { OpenMatEditor } from './OpenMatEditor'

/** `/admin/open-mats/nouveau` et `/admin/open-mats/:id`. */
export function AdminOpenMatFormPage() {
  return <OpenMatEditor repo={adminRepository} basePath="/admin" listPath="/admin" listLabel="Tableau de bord" mode="admin" />
}
