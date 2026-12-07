import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { cleanText, LIMITS, markActive, rateLimiter, normalizeEmail, normalizeInstagram, safeUrl } from '@/lib/security'
import { useSyncExternalStore } from 'react'
import { auth, COLLECTIONS, db, firebaseEnabled } from '@/lib/firebase'
import type { Club, ClubInput } from '@/lib/types'

/**
 * Comptes club : Firebase Authentication + une fiche `openmatClubs/{uid}`.
 * Un club qui s'inscrit est « en attente » tant qu'un admin ne l'a pas validé ;
 * les règles Firestore lui refusent tout le reste jusque-là. La fiche est
 * écoutée en direct : le club voit sa validation arriver sans recharger.
 */

export interface ClubAuthState {
  ready: boolean
  user: { uid: string; email: string } | null
  /** null : connecté mais aucun club associé à ce compte. */
  club: Club | null
}

export type ClubAuthError =
  | 'invalid'
  | 'email-in-use'
  | 'weak-password'
  | 'rate-limited'
  | 'network'
  | 'config'
  | 'cancelled'
  | 'unknown'

type Result = { ok: true } | { ok: false; error: ClubAuthError }

const listeners = new Set<() => void>()
let state: ClubAuthState = { ready: !firebaseEnabled, user: null, club: null }
const set = (next: ClubAuthState) => {
  state = next
  listeners.forEach((l) => l())
}

if (firebaseEnabled && auth) {
  let stopClub: (() => void) | null = null
  onAuthStateChanged(auth, (user) => {
    stopClub?.()
    stopClub = null
    if (!user) return set({ ready: true, user: null, club: null })
    const u = { uid: user.uid, email: user.email ?? '' }
    stopClub = onSnapshot(
      doc(db!, COLLECTIONS.clubs, user.uid),
      (snap) => set({ ready: true, user: u, club: snap.exists() ? ({ ...(snap.data() as Omit<Club, 'uid'>), uid: snap.id } as Club) : null }),
      () => set({ ready: true, user: u, club: null }),
    )
  })
}

function toError(e: unknown): ClubAuthError {
  const code = (e as { code?: string }).code ?? ''
  if (code === 'auth/email-already-in-use') return 'email-in-use'
  if (code === 'auth/weak-password') return 'weak-password'
  if (code === 'auth/too-many-requests') return 'rate-limited'
  if (code === 'auth/network-request-failed') return 'network'
  if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') return 'config'
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return 'cancelled'
  if (code.startsWith('auth/invalid') || code === 'auth/user-not-found' || code === 'auth/wrong-password') return 'invalid'
  console.error(e)
  return 'unknown'
}

async function run(fn: () => Promise<unknown>): Promise<Result> {
  if (!firebaseEnabled || !auth) return { ok: false, error: 'config' }
  try {
    await fn()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: toError(e) }
  }
}

// 5 échecs de connexion par quart d'heure, 3 demandes de nouveau mot de passe par heure
const loginLimit = rateLimiter('club-login', 5, 15 * 60 * 1000)
const resetLimit = rateLimiter('club-reset', 3, 60 * 60 * 1000)

export const clubLogin = async (email: string, password: string): Promise<Result> => {
  if (!loginLimit.check().ok) return { ok: false, error: 'rate-limited' }
  const res = await run(() => signInWithEmailAndPassword(auth!, email.trim(), password))
  if (res.ok) {
    loginLimit.reset()
    markActive('club')
  } else if (res.error === 'invalid') loginLimit.hit()
  return res
}

export const clubLoginWithGoogle = async () => {
  const res = await run(() => signInWithPopup(auth!, new GoogleAuthProvider()))
  if (res.ok) markActive('club')
  return res
}

export const resetClubPassword = async (email: string): Promise<Result> => {
  if (!resetLimit.check().ok) return { ok: false, error: 'rate-limited' }
  resetLimit.hit()
  const res = await run(() => sendPasswordResetEmail(auth!, email.trim()))
  // ne jamais révéler si un compte existe pour cet e-mail
  return !res.ok && res.error !== 'network' && res.error !== 'rate-limited' && res.error !== 'config' ? { ok: true } : res
}

export const clubLogout = () => (auth ? signOut(auth) : Promise.resolve())

/** Crée la fiche club (statut « en attente ») pour le compte connecté. */
async function writeClub(uid: string, input: ClubInput) {
  const club: Omit<Club, 'uid'> = {
    name: cleanText(input.name, LIMITS.name),
    contactName: cleanText(input.contactName, LIMITS.name),
    email: normalizeEmail(input.email),
    phone: cleanText(input.phone, LIMITS.phone) || undefined,
    city: cleanText(input.city, LIMITS.city),
    departmentCode: cleanText(input.departmentCode, 3),
    website: safeUrl(input.website),
    instagram: normalizeInstagram(input.instagram),
    message: cleanText(input.message, LIMITS.message, true) || undefined,
    status: 'pending',
    createdAt: new Date().toISOString(),
  }
  // champs vides retirés : les règles contrôlent la liste exacte des clés
  await setDoc(doc(db!, COLLECTIONS.clubs, uid), JSON.parse(JSON.stringify(club)))
}

/**
 * Inscription d'un club. Sans mot de passe, utilise le compte déjà connecté
 * (Google) ; sinon crée le compte e-mail + mot de passe.
 */
export function signUpClub(input: ClubInput, password?: string): Promise<Result> {
  return run(async () => {
    let uid = auth!.currentUser?.uid
    if (password) uid = (await createUserWithEmailAndPassword(auth!, input.email.trim(), password)).user.uid
    if (!uid) throw Object.assign(new Error('not signed in'), { code: 'auth/invalid-user' })
    await writeClub(uid, input)
  })
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export const useClubAuth = () => useSyncExternalStore(subscribe, () => state)
