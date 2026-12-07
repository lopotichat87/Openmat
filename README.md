# Où Rouler

Annuaire des open mats de jiu-jitsu brésilien et de grappling (Gi / No-Gi) en France, par région et par département.

## Démarrer

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # build de production dans dist/
```

Stack : Vite · React 19 · TypeScript · Tailwind CSS v4 · React Router · Motion · Lenis.

## Structure

```
src/
  app/router.tsx              routes (point d'entrée pour une future partie /admin)
  styles/index.css            design tokens (@theme) : couleurs, typo, rayons
  site.config.ts              réglages globaux (e-mail de contact, réseaux)
  components/
    effects/                  canvas animés : ParticleField (hero), PixelField, FranceMap, RaysField
    layout/                   Header, Footer, RootLayout, PageHeader
    ui/                       Button, Frame, Sparkle, RevealText, Tag
  features/
    landing/                  page d'accueil et ses sections
    open-mats/                annuaire : composants, filtres (dans l'URL), pages région / département / fiche
    misc/                     à propos, 404
  data/
    geo/                      18 régions, 101 départements, contour de la France
    open-mats.seed.ts         DONNÉES D'EXEMPLE (clubs fictifs) — à remplacer
  lib/
    types.ts                  modèle OpenMat (statut de modération prévu pour l'admin)
    open-mats-repository.ts   accès public aux données (Firestore ou local)
    firestore-repositories.ts implémentations Firestore (public + admin)
    admin-repository.ts       accès back-office
    auth.ts / firebase.ts     connexion admin, initialisation Firebase
```

## Firebase (données et connexion)

Le site lit et écrit dans **Firestore** et la connexion admin passe par **Firebase Authentication**.
Config dans `.env.local` (voir `.env.example`). Sans ces variables, le site retombe sur un mode local
(données dans le navigateur) pour développer hors ligne.

- Projet dédié : `openmat-80917` (Firestore en `eur3`, Europe ; offre gratuite Spark), app web « Openmat ».
- Règles : `firestore.rules`. Déployer : `npm run deploy:rules`.
- Qui peut quoi : tout le monde lit les open mats publiés ; seuls l'admin et les clubs validés en ajoutent
  (plus de formulaire public de proposition). Les comptes listés dans `openmatAdmins/{uid}` voient tout et modifient tout.

## Back-office (`/admin`)

- `/admin/connexion` : « Continuer avec Google » ou e-mail + mot de passe. Le compte doit être admin.
- **Ajouter un admin** : il se connecte une fois (il verra « pas les droits admin »), puis dans la console
  Firebase → Firestore → collection `openmatAdmins` → nouveau document dont l'ID est son UID
  (Authentication → Utilisateurs). Aucun bouton du site ne donne ce droit, volontairement.
- `/admin` : tableau de bord (à valider / publiés / archivés), recherche, valider, refuser, archiver,
  republier, supprimer (annulables), mises à jour en direct.
- `/admin/open-mats/nouveau` et `/admin/open-mats/:id` : création et modification avec aperçu du billet.
- `/admin/clubs` : demandes de comptes club à valider, refuser ou suspendre.

## Espace club (`/club`)

- `/club/inscription` : le club crée son compte (Google ou e-mail + mot de passe). Fiche `openmatClubs/{uid}`
  au statut « en attente » ; un admin la valide dans `/admin/clubs`, et l'espace s'ouvre aussitôt (en direct).
- `/club` : tableau de bord (prochaines séances, places prises, notifications en direct), `/club/open-mats`
  (ses open mats, publiés directement), `/club/inscrits` (par séance, inscrits / intéressés / annulés, export CSV).
- Chaque open mat a son formulaire d'inscription, réglé par le club : places par séance, ceinture, téléphone,
  une question libre. Sur la fiche publique, on choisit une séance puis « Je viens » ou « Ça m'intéresse ».
- Données : `openmatRegistrations` (lisibles par le club concerné et les admins uniquement) et
  `openmatSessions` (compteurs publics, modifiés en même temps qu'une inscription, vérifié par les règles).
- Pas d'e-mail automatique (il faudrait des Cloud Functions, donc l'offre Blaze) : les notifications sont
  dans l'espace club et l'onglet du navigateur.

## Design

Structure inspirée d'atlantic.vc (fond noir étagé, bordures filaires, labels mono à large tracking,
titres très grands en graisse 400), avec une palette propre au projet :
`chalk #EEE9DF` (texte / bordures), `tatami #C6F432` (mots-clés, particules), `belt #FF4B2B` (actions).

## Sécurité

- **Règles Firestore** (`firestore.rules`) : la vraie barrière. Formats vérifiés côté serveur (e-mail, téléphone,
  liens `https://` uniquement, Instagram, tailles maximales, listes fermées), pas d'inscription à une séance passée,
  données personnelles (inscrits, clubs, admins) illisibles par le public. Tests sur l'émulateur avant chaque déploiement.
- **Formulaires** (`src/lib/security.ts`) : nettoyage des saisies, champ piège anti-robots + délai minimal,
  limite par appareil (6 inscriptions / 10 min, 3 demandes club / h, 5 échecs de connexion / 15 min,
  3 réinitialisations de mot de passe / h), mots de passe club de 10 caractères avec lettres et chiffres.
- **Sessions** : déconnexion après 30 min d'inactivité (admin) et 2 h (club) ; un admin dont le document
  `openmatAdmins` est supprimé est déconnecté immédiatement. Connexion locale de développement absente du build.
- **Export CSV** protégé contre l'injection de formules Excel.
- **En-têtes HTTP** (`firebase.json`, repris par `vite preview`) : CSP stricte, HSTS, anti-iframe, nosniff,
  Referrer-Policy, Permissions-Policy.

## SEO

- **Balises par page** : `src/lib/seo.ts` (`useSeo`) règle titre, description, canonical, Open Graph,
  Twitter et données structurées JSON-LD (`WebSite`, `BreadcrumbList`, `SportsActivityLocation` avec
  horaires pour chaque open mat). Back-office, espace club et 404 sont en `noindex`.
- **Image de partage** : `public/og.png` (1200×630).
- **sitemap.xml et robots.txt** : générés au build par `scripts/seo-plugin.ts`. Le sitemap contient
  les pages fixes, les régions et départements qui ont des open mats, et chaque fiche publiée (lue
  dans Firestore). `robots.txt` bloque `/admin` et `/club` (sauf `/club/inscription`).
- **Adresse du site** : `VITE_SITE_URL` (ex. `https://ourouler.fr`), sinon le domaine de production Vercel.
- **App Check imposé sur Firestore** : le build ne peut plus lire les open mats sans jeton. Créer un
  jeton de débogage (console Firebase → App Check → Applications → Gérer les jetons de débogage) et le
  mettre dans la variable Vercel `APPCHECK_DEBUG_TOKEN`. Sans lui, le sitemap liste quand même toutes
  les régions et départements, sans les fiches.
- **Après la mise en ligne** : ajouter le site dans Google Search Console et y soumettre `/sitemap.xml`.

## Déploiement (Vercel)

`vercel.json` : redirection SPA vers `index.html`, mêmes en-têtes de sécurité que `firebase.json`,
cache long sur `/assets`. Variables à définir sur Vercel : les `VITE_FIREBASE_*`,
`VITE_RECAPTCHA_SITE_KEY` et `VITE_SITE_URL` (jamais `VITE_ADMIN_*`). Tout nouveau domaine doit être
ajouté à la clé reCAPTCHA Enterprise et aux domaines autorisés de Firebase Auth.
