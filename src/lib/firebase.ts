import { initializeApp, type FirebaseApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import { getAuth, type Auth } from 'firebase/auth'
import { initializeFirestore, type Firestore } from 'firebase/firestore'

/**
 * Connexion à Firebase (Firestore + Auth). La config vient de `.env.local`
 * (voir `.env.example`). Sans config, le site retombe sur le stockage local
 * du navigateur : pratique pour développer sans projet Firebase.
 *
 * Ces clés ne sont pas des secrets : elles identifient le projet. Ce qui
 * protège les données, ce sont les règles `firestore.rules`.
 */
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const firebaseEnabled = Boolean(config.apiKey && config.projectId && config.appId)

let app: FirebaseApp | null = null
let db: Firestore | null = null
let auth: Auth | null = null

if (firebaseEnabled) {
  app = initializeApp(config)
  // App Check : prouve à Firestore que la requête vient bien du site (pas d'un script).
  // Clé reCAPTCHA Enterprise publique, autorisée pour localhost et les domaines Firebase.
  const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY
  if (siteKey) initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(siteKey), isTokenAutoRefreshEnabled: true })
  // les champs facultatifs vides (undefined) sont simplement omis
  db = initializeFirestore(app, { ignoreUndefinedProperties: true })
  auth = getAuth(app)
}

export { app, auth, db }

/** Nom des collections Firestore. */
export const COLLECTIONS = {
  openMats: 'openMats',
  // préfixé : le projet Firebase est partagé avec une autre app
  admins: 'openmatAdmins',
  clubs: 'openmatClubs',
  registrations: 'openmatRegistrations',
  sessions: 'openmatSessions',
} as const
