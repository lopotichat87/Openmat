import { useEffect, useRef } from 'react'

/**
 * Sécurité côté navigateur : nettoyage des saisies, liens sûrs, anti-robots,
 * limitation des tentatives, déconnexion après inactivité.
 * Rien ici ne remplace les règles Firestore (firestore.rules) : c'est la
 * première barrière, les règles sont la vraie.
 */

/* ───────── saisies ───────── */

/** Limites communes aux formulaires et aux règles Firestore. */
export const LIMITS = {
  name: 120,
  person: 60,
  email: 200,
  phone: 30,
  city: 80,
  url: 300,
  instagram: 31,
  message: 1000,
  answer: 500,
  password: 128,
} as const

// caractères de contrôle et invisibles (sauf retour à la ligne)
const CONTROL = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F​-‏‪-‮⁦-⁩﻿]/g

/** Retire les caractères invisibles, les espaces superflus, coupe à `max`. */
export function cleanText(value: string | undefined, max: number, multiline = false): string {
  let v = (value ?? '').replace(CONTROL, '')
  v = multiline ? v.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n') : v.replace(/\s+/g, ' ')
  return v.trim().slice(0, max)
}

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/
export const isEmail = (v: string) => v.length <= LIMITS.email && EMAIL_RE.test(v.trim())
export const normalizeEmail = (v: string) => cleanText(v, LIMITS.email).toLowerCase()

/** Téléphone : chiffres, +, espaces, points, tirets, parenthèses ; 6 à 20 chiffres. */
export function isPhone(v: string) {
  if (!/^[0-9+().\s-]{0,30}$/.test(v)) return false
  const digits = v.replace(/\D/g, '').length
  return digits >= 6 && digits <= 20
}

/**
 * Lien web sûr : http(s) uniquement. Bloque `javascript:`, `data:`… qui
 * exécuteraient du code au clic. Renvoie undefined si le lien n'est pas sûr.
 */
export function safeUrl(value: string | undefined): string | undefined {
  const v = (value ?? '').trim()
  if (!v || v.length > LIMITS.url) return undefined
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return undefined
    if (!u.hostname.includes('.')) return undefined
    return u.href
  } catch {
    return undefined
  }
}

/** « @club », « instagram.com/club/ » → « @club » ; undefined si invalide. */
export function normalizeInstagram(value: string | undefined): string | undefined {
  const v = (value ?? '').trim()
  if (!v) return undefined
  const handle = v.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '')
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? `@${handle}` : undefined
}

/* ───────── mots de passe ───────── */

const COMMON = ['password', 'motdepasse', 'azerty', 'qwerty', '123456', '000000', '111111', 'openmat', 'jiujitsu', 'admin', 'soleil', 'bonjour']

/** Problème du mot de passe, ou null s'il est acceptable. */
export function passwordProblem(pw: string, email = ''): string | null {
  if (pw.length < 10) return 'au moins 10 caractères'
  if (pw.length > LIMITS.password) return '128 caractères au maximum'
  if (!/[a-zA-Z]/.test(pw) || !/[0-9]/.test(pw)) return 'au moins une lettre et un chiffre'
  const lower = pw.toLowerCase()
  if (COMMON.some((w) => lower.includes(w))) return 'trop courant'
  const local = email.split('@')[0]?.toLowerCase()
  if (local && local.length >= 4 && lower.includes(local)) return 'ne doit pas contenir ton e-mail'
  if (/^(.)\1+$/.test(pw)) return 'trop simple'
  return null
}

/* ───────── anti-robots ───────── */

/**
 * Champ piège invisible + délai minimal de remplissage. Un humain ne voit
 * pas le champ et met plus de quelques secondes à remplir un formulaire.
 */
export function useBotGuard(minMs = 2500) {
  const start = useRef(Date.now())
  const trap = useRef<HTMLInputElement>(null)
  return {
    trapProps: {
      ref: trap,
      type: 'text',
      name: 'company_website',
      tabIndex: -1,
      autoComplete: 'off',
      'aria-hidden': true,
      defaultValue: '',
      style: { position: 'absolute', left: '-10000px', width: 1, height: 1, opacity: 0 } as const,
    },
    /** true si l'envoi ressemble à un robot. */
    isBot: () => Boolean(trap.current?.value) || Date.now() - start.current < minMs,
  }
}

/* ───────── limitation des tentatives ───────── */

const RL_PREFIX = 'openmat:rl:'

function readHits(key: string, windowMs: number): number[] {
  try {
    const raw = localStorage.getItem(RL_PREFIX + key)
    const list = raw ? (JSON.parse(raw) as number[]) : []
    const now = Date.now()
    return Array.isArray(list) ? list.filter((t) => typeof t === 'number' && now - t < windowMs) : []
  } catch {
    return []
  }
}

/**
 * Limite `max` actions par fenêtre de `windowMs` sur ce navigateur.
 * `check` dit si c'est permis (et dans combien de secondes sinon),
 * `hit` compte une action, `reset` efface (ex. connexion réussie).
 */
export function rateLimiter(key: string, max: number, windowMs: number) {
  return {
    check(): { ok: true } | { ok: false; retryIn: number } {
      const hits = readHits(key, windowMs)
      if (hits.length < max) return { ok: true }
      return { ok: false, retryIn: Math.max(1, Math.ceil((hits[0] + windowMs - Date.now()) / 1000)) }
    },
    hit() {
      const hits = [...readHits(key, windowMs), Date.now()].slice(-max)
      try {
        localStorage.setItem(RL_PREFIX + key, JSON.stringify(hits))
      } catch {
        /* stockage plein ou bloqué */
      }
    },
    reset() {
      try {
        localStorage.removeItem(RL_PREFIX + key)
      } catch {
        /* rien */
      }
    },
  }
}

export const formatWait = (s: number) => (s < 60 ? `${s} s` : `${Math.ceil(s / 60)} min`)

/* ───────── sessions ───────── */

const ACTIVITY = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const

/** Marque posée quand la session a expiré, lue par la page de connexion. */
export const IDLE_FLAG = 'openmat:idle-logout'

/** Lit (et efface) la marque d'expiration pour `who`. */
export function takeIdleFlag(who: 'admin' | 'club') {
  try {
    if (sessionStorage.getItem(IDLE_FLAG) !== who) return false
    sessionStorage.removeItem(IDLE_FLAG)
    return true
  } catch {
    return false
  }
}

/** À appeler juste après une connexion réussie : repart d'une session neuve. */
export function markActive(key: string) {
  try {
    localStorage.setItem(`openmat:active:${key}`, String(Date.now()))
  } catch {
    /* rien */
  }
}

/**
 * Déconnecte après `ms` sans activité, y compris si l'onglet est resté
 * fermé ou en veille (heure de la dernière activité partagée entre onglets).
 */
export function useIdleLogout(key: string, ms: number, onIdle: () => void, enabled = true) {
  const cb = useRef(onIdle)
  cb.current = onIdle
  useEffect(() => {
    if (!enabled) return
    const k = `openmat:active:${key}`
    const touch = () => {
      try {
        localStorage.setItem(k, String(Date.now()))
      } catch {
        /* rien */
      }
    }
    const last = () => Number(localStorage.getItem(k) ?? Date.now())
    const check = () => {
      if (Date.now() - last() > ms) {
        localStorage.removeItem(k)
        cb.current()
      }
    }
    check()
    touch()
    let throttle = 0
    const onActivity = () => {
      const now = Date.now()
      if (now - throttle > 15_000) {
        throttle = now
        touch()
      }
    }
    ACTIVITY.forEach((e) => window.addEventListener(e, onActivity, { passive: true }))
    document.addEventListener('visibilitychange', check)
    const t = setInterval(check, 30_000)
    return () => {
      ACTIVITY.forEach((e) => window.removeEventListener(e, onActivity))
      document.removeEventListener('visibilitychange', check)
      clearInterval(t)
    }
  }, [key, ms, enabled])
}
