import { CITY_COORDS, OPEN_MATS_SEED } from '@/data/open-mats.seed'
import { slugify } from '@/lib/slugify'
import { bumpData } from '@/lib/data-version'
import type { OpenMat, OpenMatInput, OpenMatStatus } from '@/lib/types'

/**
 * Repli quand Firebase n'est pas configuré : stockage des open mats côté navigateur (localStorage), en attendant une vraie
 * base de données. Le site public et le back-office lisent et écrivent ici,
 * via les repositories : pour passer à une API, on remplace ce fichier sans
 * toucher à l'interface.
 */

const KEY = 'openmat:db:v1'

function load(): OpenMat[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as OpenMat[]
  } catch {
    /* données illisibles : on repart des données de démo */
  }
  return structuredClone(OPEN_MATS_SEED)
}

let items: OpenMat[] = load()

function commit(next: OpenMat[]) {
  items = next
  try {
    localStorage.setItem(KEY, JSON.stringify(items))
  } catch {
    /* stockage plein ou bloqué : les changements restent en mémoire */
  }
  bumpData()
}

// un autre onglet (ex. le formulaire public) a modifié les données
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    items = load()
    bumpData()
  })
}

const now = () => new Date().toISOString()

function uniqueSlug(base: string, ignoreId?: string) {
  const root = slugify(base) || 'open-mat'
  let slug = root
  let n = 2
  while (items.some((o) => o.slug === slug && o.id !== ignoreId)) slug = `${root}-${n++}`
  return slug
}

function nextId() {
  const max = items.reduce((m, o) => Math.max(m, Number.parseInt(o.id, 10) || 0), 0)
  return String(max + 1).padStart(3, '0')
}

export const store = {
  all: () => items,
  getById: (id: string) => items.find((o) => o.id === id),
  getBySlug: (slug: string) => items.find((o) => o.slug === slug),

  create(input: OpenMatInput, status: OpenMatStatus = 'pending'): OpenMat {
    const t = now()
    const om: OpenMat = {
      ...input,
      coords: input.coords ?? CITY_COORDS[input.city],
      id: nextId(),
      slug: uniqueSlug(`${input.city}-${input.club}`),
      status: input.status ?? status,
      createdAt: t,
      updatedAt: t,
    }
    commit([...items, om])
    return om
  },

  update(id: string, patch: Partial<OpenMatInput> & { status?: OpenMatStatus }): OpenMat | undefined {
    const prev = items.find((o) => o.id === id)
    if (!prev) return undefined
    const merged = { ...prev, ...patch }
    const renamed = merged.city !== prev.city || merged.club !== prev.club
    const next: OpenMat = {
      ...merged,
      slug: renamed ? uniqueSlug(`${merged.city}-${merged.club}`, id) : prev.slug,
      coords: patch.city && patch.city !== prev.city ? CITY_COORDS[patch.city] : merged.coords,
      updatedAt: now(),
    }
    commit(items.map((o) => (o.id === id ? next : o)))
    return next
  },

  remove(id: string) {
    commit(items.filter((o) => o.id !== id))
  },

  /** Remet un open mat supprimé (bouton « Annuler »). */
  restore(om: OpenMat) {
    if (items.some((o) => o.id === om.id)) return
    commit([...items, om])
  },

  /** Remet les données de démo (utile en développement). */
  reset() {
    commit(structuredClone(OPEN_MATS_SEED))
  },

}
