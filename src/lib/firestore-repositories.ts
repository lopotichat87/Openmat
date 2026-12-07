import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { CITY_COORDS, OPEN_MATS_SEED } from '@/data/open-mats.seed'
import { bumpData } from '@/lib/data-version'
import { COLLECTIONS, db } from '@/lib/firebase'
import type { AdminRepository } from '@/lib/admin-repository'
import type { OpenMatsRepository } from '@/lib/open-mats-repository'
import { slugify } from '@/lib/slugify'
import type { OpenMat, OpenMatInput, OpenMatStatus } from '@/lib/types'

/**
 * Implémentations Firestore des repositories public et admin.
 * Collection `openMats` : un document par open mat (l'identifiant du document
 * est l'id de l'open mat). Qui peut lire / écrire quoi : voir `firestore.rules`.
 */

const col = () => collection(db!, COLLECTIONS.openMats)
const now = () => new Date().toISOString()

export function fromDoc(d: QueryDocumentSnapshot<DocumentData> | { id: string; data: () => DocumentData | undefined }): OpenMat {
  return { ...(d.data() as Omit<OpenMat, 'id'>), id: d.id }
}

/** Données à écrire : sans `id` (c'est l'identifiant du document). */
export function toData(om: OpenMat): Omit<OpenMat, 'id'> {
  const { id: _id, ...data } = om
  return data
}

/** Identifiant lisible et croissant (« 021 ») : garde des couleurs de billet bien réparties. */
async function nextNumericId(): Promise<string> {
  const snap = await getDocs(col())
  const max = snap.docs.reduce((m, d) => Math.max(m, Number.parseInt(d.id, 10) || 0), 0)
  return String(max + 1).padStart(3, '0')
}

/* ───────── public ───────── */

// petit cache : la landing demande la liste plusieurs fois au chargement
let cache: { at: number; data: Promise<OpenMat[]> } | null = null
const CACHE_MS = 30_000

function getPublished(): Promise<OpenMat[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data
  const data = getDocs(query(col(), where('status', '==', 'published'))).then((s) => s.docs.map(fromDoc))
  cache = { at: Date.now(), data }
  data.catch(() => (cache = null))
  return data
}
export const invalidate = () => {
  cache = null
}

async function publishedSlugTaken(slug: string, ignoreId?: string) {
  const s = await getDocs(query(col(), where('status', '==', 'published'), where('slug', '==', slug), limit(2)))
  return s.docs.some((d) => d.id !== ignoreId)
}

/** Slug lisible ; un suffixe court s'il est déjà pris par un open mat publié. */
export async function makeSlug(city: string, club: string, ignoreId?: string) {
  const base = slugify(`${city}-${club}`) || 'open-mat'
  if (!(await publishedSlugTaken(base, ignoreId))) return base
  return `${base}-${Math.random().toString(36).slice(2, 6)}`
}

export const firestorePublicRepository: OpenMatsRepository = {
  async list(filters) {
    const { matchesFilters } = await import('@/lib/open-mats-repository')
    return (await getPublished())
      .filter((om) => matchesFilters(om, filters))
      .sort((a, b) => a.city.localeCompare(b.city, 'fr'))
  },
  async getBySlug(slug) {
    const s = await getDocs(query(col(), where('status', '==', 'published'), where('slug', '==', slug), limit(1)))
    return s.docs[0] ? fromDoc(s.docs[0]) : undefined
  },
  async countByRegion() {
    const { getDepartment } = await import('@/data/geo/france')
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

/* ───────── admin ───────── */

export const firestoreAdminRepository: AdminRepository & {
  watch(): () => void
  importSeed(): Promise<number>
} = {
  async list(status = 'all') {
    const q = status === 'all' ? col() : query(col(), where('status', '==', status))
    const s = await getDocs(q)
    return s.docs.map(fromDoc).sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
  },
  async getById(id) {
    const d = await getDoc(doc(col(), id))
    return d.exists() ? fromDoc(d) : undefined
  },
  async create(input) {
    const t = now()
    const id = await nextNumericId()
    const om: OpenMat = {
      ...input,
      coords: input.coords ?? CITY_COORDS[input.city],
      id,
      slug: await makeSlug(input.city, input.club),
      status: input.status ?? 'published',
      createdAt: t,
      updatedAt: t,
    }
    await setDoc(doc(col(), id), toData(om))
    invalidate()
    bumpData()
    return om
  },
  async update(id, patch) {
    const prev = await this.getById(id)
    if (!prev) return undefined
    const merged: OpenMat = { ...prev, ...patch, id, updatedAt: now() }
    if (merged.city !== prev.city || merged.club !== prev.club) {
      merged.slug = await makeSlug(merged.city, merged.club, id)
      if (merged.city !== prev.city) merged.coords = CITY_COORDS[merged.city] ?? merged.coords
    }
    await setDoc(doc(col(), id), toData(merged))
    invalidate()
    bumpData()
    return merged
  },
  async setStatus(id, status: OpenMatStatus) {
    await updateDoc(doc(col(), id), { status, updatedAt: now() })
    invalidate()
    bumpData()
    return this.getById(id)
  },
  async remove(id) {
    await deleteDoc(doc(col(), id))
    invalidate()
    bumpData()
  },
  async restore(om) {
    await setDoc(doc(col(), om.id), toData(om))
    invalidate()
    bumpData()
  },
  async counts() {
    const out = { all: 0, pending: 0, published: 0, archived: 0 }
    for (const o of await this.list('all')) {
      out.all++
      out[o.status]++
    }
    return out
  },

  /** Écoute la collection en direct : une nouvelle proposition apparaît sans recharger. */
  watch() {
    let first = true
    return onSnapshot(col(), () => {
      if (first) {
        first = false
        return
      }
      invalidate()
      bumpData()
    })
  },

  /** Importe les open mats de démonstration (base vide uniquement). */
  async importSeed() {
    const batch = writeBatch(db!)
    for (const om of OPEN_MATS_SEED) batch.set(doc(col(), om.id), toData({ ...om, updatedAt: now() }))
    await batch.commit()
    invalidate()
    bumpData()
    return OPEN_MATS_SEED.length
  },
}

export type { OpenMatInput }
