import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import { seoPlugin } from './scripts/seo-plugin.ts'

// En-têtes de sécurité de firebase.json, appliqués aussi à `vite preview`
// pour tester le site compilé dans les mêmes conditions qu'en ligne.
// (vercel.json reprend les mêmes en-têtes pour la production.)
const firebase = JSON.parse(readFileSync(new URL('./firebase.json', import.meta.url), 'utf8'))
const securityHeaders: Record<string, string> = Object.fromEntries(
  (firebase.hosting?.headers ?? [])
    .filter((h: { source: string }) => h.source === '**')
    .flatMap((h: { headers: { key: string; value: string }[] }) => h.headers.map((x) => [x.key, x.value])),
)
// HTTPS forcé : sans objet sur localhost
delete securityHeaders['Strict-Transport-Security']
securityHeaders['Content-Security-Policy'] = securityHeaders['Content-Security-Policy']?.replace('; upgrade-insecure-requests', '')

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  // adresse publique : VITE_SITE_URL, sinon le domaine de production Vercel
  const siteUrl = (
    env.VITE_SITE_URL ||
    (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:4173')
  ).replace(/\/$/, '')

  return {
    plugins: [
      react(),
      tailwindcss(),
      seoPlugin({
        siteUrl,
        projectId: env.VITE_FIREBASE_PROJECT_ID,
        apiKey: env.VITE_FIREBASE_API_KEY,
        appId: env.VITE_FIREBASE_APP_ID,
        // jeton de débogage App Check (variable de build, facultative) : nécessaire
        // pour lire les open mats une fois App Check imposé sur Firestore
        appCheckDebugToken: env.APPCHECK_DEBUG_TOKEN,
      }),
    ],
    define: { 'import.meta.env.VITE_SITE_URL': JSON.stringify(siteUrl) },
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    preview: { headers: securityHeaders },
  }
})
