import { firebaseEnabled } from '@/lib/firebase'
import { firestoreAdminRepository } from '@/lib/firestore-repositories'
import { store } from '@/lib/open-mats-store'
import type { OpenMat, OpenMatInput, OpenMatStatus } from '@/lib/types'

/**
 * Accès back-office : voit tous les statuts et peut tout modifier.
 * Firestore si Firebase est configuré (droits vérifiés par firestore.rules),
 * sinon stockage local du navigateur.
 */
export interface AdminRepository {
  list(status?: OpenMatStatus | 'all'): Promise<OpenMat[]>
  getById(id: string): Promise<OpenMat | undefined>
  create(input: OpenMatInput): Promise<OpenMat>
  update(id: string, patch: Partial<OpenMatInput> & { status?: OpenMatStatus }): Promise<OpenMat | undefined>
  setStatus(id: string, status: OpenMatStatus): Promise<OpenMat | undefined>
  remove(id: string): Promise<void>
  restore(om: OpenMat): Promise<void>
  counts(): Promise<Record<OpenMatStatus | 'all', number>>
  /** Écoute les changements en direct (Firestore) ; renvoie de quoi arrêter. */
  watch?(): () => void
  /** Importe les données de démo dans une base vide. */
  importSeed?(): Promise<number>
}

const byRecent = (a: OpenMat, b: OpenMat) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')

const localAdminRepository: AdminRepository = {
  async list(status = 'all') {
    return store
      .all()
      .filter((o) => status === 'all' || o.status === status)
      .sort(byRecent)
  },
  async getById(id) {
    return store.getById(id)
  },
  async create(input) {
    return store.create(input, input.status ?? 'published')
  },
  async update(id, patch) {
    return store.update(id, patch)
  },
  async setStatus(id, status) {
    return store.update(id, { status })
  },
  async remove(id) {
    store.remove(id)
  },
  async restore(om) {
    store.restore(om)
  },
  async counts() {
    const out = { all: 0, pending: 0, published: 0, archived: 0 }
    for (const o of store.all()) {
      out.all++
      out[o.status]++
    }
    return out
  },
}

export const adminRepository: AdminRepository = firebaseEnabled ? firestoreAdminRepository : localAdminRepository
