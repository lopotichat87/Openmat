import { getDepartment, getRegion } from '@/data/geo/france'
import { slugify } from '@/lib/slugify'
import { firebaseEnabled } from '@/lib/firebase'
import { firestorePublicRepository } from '@/lib/firestore-repositories'
import { store } from '@/lib/open-mats-store'
import type { OpenMat, OpenMatFilters } from '@/lib/types'

/**
 * Point d'accès public aux open mats (seuls les publiés sont visibles).
 * Avec Firebase configuré : Firestore. Sinon : stockage local du navigateur.
 */
export interface OpenMatsRepository {
  list(filters?: OpenMatFilters): Promise<OpenMat[]>
  getBySlug(slug: string): Promise<OpenMat | undefined>
  countByRegion(): Promise<Record<string, number>>
  countByDepartment(): Promise<Record<string, number>>
  /** Proposition depuis le formulaire public : arrive « en attente » dans le back-office. */
}

export function matchesFilters(om: OpenMat, f: OpenMatFilters = {}): boolean {
  if (om.status !== 'published') return false
  const dept = getDepartment(om.departmentCode)
  if (f.region) {
    const region = getRegion(f.region)
    if (!region || dept?.regionCode !== region.code) return false
  }
  if (f.department) {
    const d = getDepartment(f.department)
    if (!d || d.code !== om.departmentCode) return false
  }
  if (f.attire && f.attire !== 'all') {
    // un créneau "mixed" répond aux deux recherches Gi et No-Gi
    if (om.attire !== f.attire && om.attire !== 'mixed') return false
  }
  if (f.discipline && f.discipline !== 'all' && !om.disciplines.includes(f.discipline)) return false
  if (f.day && f.day !== 'all' && !om.schedules.some((s) => s.day === f.day)) return false
  if (f.free && om.price > 0) return false
  if (f.q) {
    const q = slugify(f.q)
    const hay = slugify([om.title, om.club, om.city, om.postalCode, dept?.name ?? ''].join(' '))
    if (!hay.includes(q)) return false
  }
  return true
}

/**
 * Construit le repository public à partir des open mats publiés.
 * Filtres et comptages sont communs. Seuls l'admin et les clubs ajoutent des open mats.
 */
export function makePublicRepository(
  getPublished: () => Promise<OpenMat[]>,
): OpenMatsRepository {
  return {
    async list(filters) {
      const all = await getPublished()
      return all.filter((om) => matchesFilters(om, filters)).sort((a, b) => a.city.localeCompare(b.city, 'fr'))
    },
    async getBySlug(slug) {
      return (await getPublished()).find((om) => om.slug === slug)
    },
    async countByRegion() {
      const out: Record<string, number> = {}
      for (const om of await getPublished()) {
        const r = getDepartment(om.departmentCode)?.regionCode
        if (r) out[r] = (out[r] ?? 0) + 1
      }
      return out
    },
    async countByDepartment() {
      const out: Record<string, number> = {}
      for (const om of await getPublished()) out[om.departmentCode] = (out[om.departmentCode] ?? 0) + 1
      return out
    },
  }
}

/** Repli sans Firebase : stockage local du navigateur. */
const localRepository = makePublicRepository(
  async () => store.all().filter((om) => om.status === 'published'),
)

export const openMatsRepository: OpenMatsRepository = firebaseEnabled ? firestorePublicRepository : localRepository
