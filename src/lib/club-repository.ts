import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { CITY_COORDS } from '@/data/open-mats.seed'
import { bumpData } from '@/lib/data-version'
import { COLLECTIONS, db } from '@/lib/firebase'
import { fromDoc, invalidate, makeSlug, toData } from '@/lib/firestore-repositories'
import { cleanText, LIMITS, normalizeEmail } from '@/lib/security'
import type { Session } from '@/lib/sessions'
import type {
  Club,
  ClubStatus,
  OpenMat,
  OpenMatInput,
  OpenMatStatus,
  Registration,
  RegistrationKind,
  SessionCounts,
} from '@/lib/types'

/**
 * Données de l'espace club (ses open mats, ses inscrits), inscriptions du
 * public et validation des clubs par l'admin. Firestore uniquement : les
 * droits sont vérifiés par `firestore.rules`.
 */

const mats = () => collection(db!, COLLECTIONS.openMats)
const regs = () => collection(db!, COLLECTIONS.registrations)
const sessions = () => collection(db!, COLLECTIONS.sessions)
const clubs = () => collection(db!, COLLECTIONS.clubs)
const now = () => new Date().toISOString()
const rid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

/* ───────── open mats d'un club ───────── */

export function clubOpenMats(uid: string) {
  const withClub = (input: Partial<OpenMatInput>) => ({ ...input, clubUid: uid })
  return {
    async list(): Promise<OpenMat[]> {
      const s = await getDocs(query(mats(), where('clubUid', '==', uid)))
      return s.docs.map(fromDoc).sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
    },
    async getById(id: string) {
      const d = await getDoc(doc(mats(), id)).catch(() => null)
      return d?.exists() ? fromDoc(d) : undefined
    },
    async create(input: OpenMatInput) {
      const t = now()
      const om: OpenMat = {
        ...(withClub(input) as OpenMatInput),
        coords: input.coords ?? CITY_COORDS[input.city],
        id: rid('c'),
        slug: await makeSlug(input.city, input.club),
        status: input.status === 'archived' ? 'archived' : 'published',
        createdAt: t,
        updatedAt: t,
      }
      await setDoc(doc(mats(), om.id), toData(om))
      invalidate()
      bumpData()
      return om
    },
    async update(id: string, patch: Partial<OpenMatInput> & { status?: OpenMatStatus }) {
      const prev = await this.getById(id)
      if (!prev) return undefined
      const merged: OpenMat = { ...prev, ...withClub(patch), id, updatedAt: now() }
      if (merged.status === 'pending') merged.status = 'published'
      if (merged.city !== prev.city || merged.club !== prev.club) {
        merged.slug = await makeSlug(merged.city, merged.club, id)
        if (merged.city !== prev.city) merged.coords = CITY_COORDS[merged.city] ?? merged.coords
      }
      await setDoc(doc(mats(), id), toData(merged))
      invalidate()
      bumpData()
      return merged
    },
    async remove(id: string) {
      await deleteDoc(doc(mats(), id))
      invalidate()
      bumpData()
    },
    async restore(om: OpenMat) {
      await setDoc(doc(mats(), om.id), toData(om))
      invalidate()
      bumpData()
    },
  }
}

/* ───────── inscrits d'un club (en direct) ───────── */

const toReg = (d: { id: string; data: () => unknown }) => ({ ...(d.data() as Omit<Registration, 'id'>), id: d.id })

/** Écoute les inscriptions du club ; `onNew` reçoit celles arrivées après l'ouverture. */
export function watchClubRegistrations(
  uid: string,
  cb: (list: Registration[]) => void,
  onNew?: (added: Registration[]) => void,
  onError?: (e: unknown) => void,
) {
  let first = true
  return onSnapshot(
    query(regs(), where('clubUid', '==', uid)),
    (snap) => {
      const list = snap.docs.map(toReg).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      if (!first && onNew) {
        const added = snap.docChanges().filter((c) => c.type === 'added').map((c) => toReg(c.doc))
        if (added.length) onNew(added)
      }
      first = false
      cb(list)
    },
    (e) => onError?.(e),
  )
}

export async function markSeen(ids: string[]) {
  if (!ids.length) return
  const batch = writeBatch(db!)
  for (const id of ids) batch.update(doc(regs(), id), { seen: true })
  await batch.commit()
}

/** Annule (ou rétablit) une inscription et met le compteur de la séance à jour. */
export async function setRegistrationStatus(r: Registration, status: Registration['status']) {
  if (r.status === status) return
  const batch = writeBatch(db!)
  batch.update(doc(regs(), r.id), { status, seen: true })
  batch.update(doc(sessions(), r.sessionId), { [r.kind]: increment(status === 'cancelled' ? -1 : 1) })
  await batch.commit()
}

/* ───────── côté public : compteurs et inscription ───────── */

export async function getSessionCounts(ids: string[]): Promise<Record<string, SessionCounts>> {
  const out: Record<string, SessionCounts> = {}
  await Promise.all(
    ids.map(async (id) => {
      const d = await getDoc(doc(sessions(), id)).catch(() => null)
      const data = d?.exists() ? (d.data() as SessionCounts) : null
      out[id] = { going: Math.max(0, data?.going ?? 0), interested: Math.max(0, data?.interested ?? 0) }
    }),
  )
  return out
}

async function hash(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text.trim().toLowerCase()))
  return [...new Uint8Array(buf)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('')
}

export interface RegistrationForm {
  firstName: string
  lastName?: string
  email: string
  phone?: string
  belt?: Registration['belt']
  answer?: string
}

export type RegisterResult = { ok: true } | { ok: false; reason: 'full' | 'duplicate' | 'closed' }

/**
 * Inscrit quelqu'un à une séance. Une transaction écrit l'inscription et
 * incrémente le compteur public de la séance en même temps (les règles
 * refusent l'un sans l'autre). Identifiant tiré de l'e-mail : une même
 * personne ne peut pas s'inscrire deux fois à la même séance.
 */
export async function register(om: OpenMat, session: Session, kind: RegistrationKind, form: RegistrationForm): Promise<RegisterResult> {
  const id = `${session.id}__${kind}__${await hash(normalizeEmail(form.email))}`
  const sessionRef = doc(sessions(), session.id)
  try {
    return await runTransaction(db!, async (tx) => {
      const snap = await tx.get(sessionRef)
      const prev: SessionCounts = snap.exists() ? (snap.data() as SessionCounts) : { going: 0, interested: 0 }
      const cap = om.registration?.capacity ?? 0
      if (kind === 'going' && cap > 0 && prev.going >= cap) return { ok: false, reason: 'full' } as const
      const reg: Omit<Registration, 'id'> = {
        openMatId: om.id,
        openMatTitle: om.title,
        clubUid: om.clubUid ?? '',
        sessionId: session.id,
        date: session.date,
        start: session.start,
        kind,
        firstName: cleanText(form.firstName, LIMITS.person),
        lastName: cleanText(form.lastName, LIMITS.person) || undefined,
        email: normalizeEmail(form.email),
        phone: cleanText(form.phone, LIMITS.phone) || undefined,
        belt: form.belt,
        answer: cleanText(form.answer, LIMITS.answer, true) || undefined,
        createdAt: now(),
        seen: false,
        status: 'confirmed',
      }
      // champs vides retirés : les règles contrôlent la liste exacte des clés
      tx.set(doc(regs(), id), JSON.parse(JSON.stringify(reg)))
      tx.set(sessionRef, {
        openMatId: om.id,
        clubUid: om.clubUid ?? '',
        date: session.date,
        start: session.start,
        going: prev.going + (kind === 'going' ? 1 : 0),
        interested: prev.interested + (kind === 'interested' ? 1 : 0),
        lastReg: id,
      })
      return { ok: true } as const
    })
  } catch (e) {
    // la règle refuse de réécrire une inscription existante
    if ((e as { code?: string }).code === 'permission-denied') return { ok: false, reason: 'duplicate' }
    throw e
  }
}

/* ───────── validation des clubs (admin) ───────── */

const toClub = (d: { id: string; data: () => unknown }) => ({ ...(d.data() as Omit<Club, 'uid'>), uid: d.id })

export function watchClubs(cb: (list: Club[]) => void, onError?: (e: unknown) => void) {
  // sans Firebase (mode local) : pas de comptes club
  if (!db) {
    cb([])
    return () => {}
  }
  return onSnapshot(
    clubs(),
    (snap) => cb(snap.docs.map(toClub).sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
    (e) => onError?.(e),
  )
}

export const setClubStatus = (uid: string, status: ClubStatus) =>
  updateDoc(doc(clubs(), uid), { status, reviewedAt: now() })

export const deleteClub = (uid: string) => deleteDoc(doc(clubs(), uid))
