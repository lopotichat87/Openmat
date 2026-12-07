import { GoogleAuthProvider, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut, type User } from 'firebase/auth'
import { doc, getDoc, onSnapshot } from 'firebase/firestore'
import { useSyncExternalStore } from 'react'
import { auth, COLLECTIONS, db, firebaseEnabled } from '@/lib/firebase'
import { markActive, rateLimiter } from '@/lib/security'

// 5 échecs de connexion par quart d'heure et par appareil
const loginLimit = rateLimiter('admin-login', 5, 15 * 60 * 1000)

/**
 * Connexion au back-office.
 *
 * - Avec Firebase : Firebase Authentication (e-mail + mot de passe). Être
 *   connecté ne suffit pas : le compte doit aussi avoir un document
 *   `admins/{uid}` dans Firestore. Les règles `firestore.rules` vérifient la
 *   même chose côté serveur, donc l'accès aux données est vraiment protégé.
 * - Sans Firebase (développement) : identifiants VITE_ADMIN_* vérifiés dans le
 *   navigateur, ce qui ne protège rien. Voir .env.example.
 */

export interface AdminSession {
  email: string
  uid?: string
  expiresAt?: number
}

export type LoginError = 'invalid' | 'not-admin' | 'rate-limited' | 'network' | 'config' | 'cancelled'

interface State {
  ready: boolean
  session: AdminSession | null
}

const listeners = new Set<() => void>()
let state: State = { ready: !firebaseEnabled, session: null }

function setState(next: State) {
  state = next
  listeners.forEach((l) => l())
}

async function isAdmin(uid: string) {
  try {
    const snap = await getDoc(doc(db!, COLLECTIONS.admins, uid))
    return snap.exists()
  } catch {
    return false
  }
}

/* ───────── mode Firebase ───────── */

if (firebaseEnabled && auth) {
  let stopWatch: (() => void) | null = null
  onAuthStateChanged(auth, async (user) => {
    stopWatch?.()
    stopWatch = null
    if (!user) return setState({ ready: true, session: null })
    const ok = await isAdmin(user.uid)
    setState({ ready: true, session: ok ? { email: user.email ?? '', uid: user.uid } : null })
    if (!ok) return
    // droits retirés pendant la session (document admin supprimé) : session coupée tout de suite
    stopWatch = onSnapshot(
      doc(db!, COLLECTIONS.admins, user.uid),
      (snap) => {
        if (!snap.exists() && state.session?.uid === user.uid) setState({ ready: true, session: null })
      },
      () => setState({ ready: true, session: null }),
    )
  })
}

/* ───────── mode local (sans Firebase) ───────── */

const KEY = 'openmat:admin-session'
const TTL = 8 * 60 * 60 * 1000
const DEV_FALLBACK = { email: 'admin@openmat.test', password: 'openmat-dev' }

function localCredentials() {
  // jamais en production : un mot de passe dans le JavaScript serait lisible par tous
  if (!import.meta.env.DEV) return null
  const email = import.meta.env.VITE_ADMIN_EMAIL ?? DEV_FALLBACK.email
  const password = import.meta.env.VITE_ADMIN_PASSWORD ?? DEV_FALLBACK.password
  return email && password ? { email, password } : null
}

if (!firebaseEnabled) {
  try {
    const raw = sessionStorage.getItem(KEY)
    const s = raw ? (JSON.parse(raw) as AdminSession) : null
    if (s?.expiresAt && s.expiresAt > Date.now()) state = { ready: true, session: s }
  } catch {
    /* session illisible : on reste déconnecté */
  }
}

/* ───────── API ───────── */

export const authConfigured = () => firebaseEnabled || localCredentials() !== null
export const authMode = firebaseEnabled ? 'firebase' : 'local'

/** Après une connexion Firebase réussie : garde la session seulement si le compte est admin. */
async function finishFirebaseLogin(user: User, fallbackEmail = ''): Promise<{ ok: true } | { ok: false; error: LoginError }> {
  if (!(await isAdmin(user.uid))) {
    await signOut(auth!)
    return { ok: false, error: 'not-admin' }
  }
  markActive('admin')
  setState({ ready: true, session: { email: user.email ?? fallbackEmail, uid: user.uid } })
  return { ok: true }
}

function firebaseError(e: unknown): LoginError {
  const code = (e as { code?: string }).code ?? ''
  if (code === 'auth/too-many-requests') return 'rate-limited'
  if (code === 'auth/network-request-failed') return 'network'
  if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') return 'config'
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return 'cancelled'
  return 'invalid'
}

/** Connexion avec le compte Google (Firebase uniquement). */
export async function loginWithGoogle(): Promise<{ ok: true } | { ok: false; error: LoginError }> {
  if (!firebaseEnabled || !auth) return { ok: false, error: 'config' }
  try {
    const cred = await signInWithPopup(auth, new GoogleAuthProvider())
    return finishFirebaseLogin(cred.user)
  } catch (e) {
    return { ok: false, error: firebaseError(e) }
  }
}

export async function login(email: string, password: string): Promise<{ ok: true } | { ok: false; error: LoginError }> {
  if (!loginLimit.check().ok) return { ok: false, error: 'rate-limited' }
  if (firebaseEnabled && auth) {
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
      const res = await finishFirebaseLogin(cred.user, email)
      if (res.ok) loginLimit.reset()
      else loginLimit.hit()
      return res
    } catch (e) {
      const error = firebaseError(e)
      if (error === 'invalid') loginLimit.hit()
      return { ok: false, error }
    }
  }

  // mode local
  await new Promise((r) => setTimeout(r, 450))
  const c = localCredentials()
  if (!c) return { ok: false, error: 'config' }
  if (email.trim().toLowerCase() !== c.email.toLowerCase() || password !== c.password) {
    loginLimit.hit()
    return { ok: false, error: 'invalid' }
  }
  loginLimit.reset()
  markActive('admin')
  const session = { email: c.email, expiresAt: Date.now() + TTL }
  sessionStorage.setItem(KEY, JSON.stringify(session))
  setState({ ready: true, session })
  return { ok: true }
}

export async function logout() {
  if (firebaseEnabled && auth) await signOut(auth)
  else sessionStorage.removeItem(KEY)
  setState({ ready: true, session: null })
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

/** Session admin en cours (null si déconnecté ou pas encore connue). */
export function useAdminSession() {
  return useSyncExternalStore(subscribe, () => state.session)
}

/** false tant que Firebase n'a pas dit si quelqu'un est connecté (au chargement). */
export function useAuthReady() {
  return useSyncExternalStore(subscribe, () => state.ready)
}
