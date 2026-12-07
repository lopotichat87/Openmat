import clsx from 'clsx'
import { motion } from 'motion/react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { clubLoginWithGoogle, clubLogout, signUpClub, useClubAuth, type ClubAuthError } from '@/lib/club-auth'
import { firebaseEnabled } from '@/lib/firebase'
import { formatWait, isEmail, isPhone, LIMITS, normalizeInstagram, passwordProblem, rateLimiter, safeUrl, useBotGuard } from '@/lib/security'
import type { ClubInput } from '@/lib/types'
import { DepartmentCombobox } from './components/DepartmentCombobox'
import { CLUB_ERRORS, ClubAuthShell, Divider, GoogleButton, LineInput } from './components/ClubAuthShell'
import { useSeo } from '@/lib/seo'
import { signupSeo } from '@/lib/seo-content'

const STEPS = [
  ['01', 'Tu inscris ton club', 'Quelques infos, deux minutes.'],
  ['02', 'On valide ton compte', 'On vérifie que le club existe, en général sous 48 h.'],
  ['03', 'Tu publies tes open mats', 'Avec un formulaire d’inscription pour chaque séance.'],
  ['04', 'Tu vois qui vient', 'Inscrits, intéressés, notifications en direct.'],
] as const

// 3 demandes d'inscription par heure et par appareil
const signupLimit = rateLimiter('club-signup', 3, 60 * 60 * 1000)

const EMPTY: ClubInput = { name: '', contactName: '', email: '', city: '', departmentCode: '' }

export function ClubSignupPage() {
  useSeo(signupSeo())
  const { ready, user, club } = useClubAuth()
  const [form, setForm] = useState<ClubInput>(EMPTY)
  const [password, setPassword] = useState('')
  const [certify, setCertify] = useState(false)
  const [touched, setTouched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<ClubAuthError | null>(null)
  // demande envoyée : écran de confirmation (avant toute redirection)
  const [sent, setSent] = useState<{ name: string; email: string } | null>(null)
  const [blocked, setBlocked] = useState<string | null>(null)
  const guard = useBotGuard()

  useEffect(() => {
    document.title = 'Inscrire mon club — Où Rouler'
  }, [])

  // connecté avec Google : l'e-mail du compte est repris
  useEffect(() => {
    if (user?.email) setForm((f) => ({ ...f, email: user.email }))
  }, [user?.email])

  if (sent) return <SentScreen name={sent.name} email={sent.email} />
  if (ready && user && club) return <Navigate to="/club" replace />

  const set = <K extends keyof ClubInput>(k: K, v: ClubInput[K]) => setForm((f) => ({ ...f, [k]: v }))
  const errors = {
    name: !form.name.trim(),
    contactName: !form.contactName.trim(),
    email: !isEmail(form.email),
    city: !form.city.trim(),
    departmentCode: !form.departmentCode,
    phone: Boolean(form.phone?.trim()) && !isPhone(form.phone ?? ''),
    website: Boolean(form.website?.trim()) && !safeUrl(form.website),
    instagram: Boolean(form.instagram?.trim()) && !normalizeInstagram(form.instagram),
    password: !user && passwordProblem(password, form.email) !== null,
    certify: !certify,
  }
  const valid = !Object.values(errors).some(Boolean)
  const bad = (k: keyof typeof errors) => touched && errors[k]

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!valid || loading) return
    setBlocked(null)
    // robot (champ piège rempli, envoi instantané) : on fait comme si tout allait bien
    if (guard.isBot()) {
      setSent({ name: form.name.trim(), email: form.email.trim() })
      return
    }
    const limit = signupLimit.check()
    if (!limit.ok) {
      setBlocked(`Trop de demandes depuis cet appareil. Réessaie dans ${formatWait(limit.retryIn)}.`)
      return
    }
    signupLimit.hit()
    setLoading(true)
    setError(null)
    const res = await signUpClub(form, user ? undefined : password)
    setLoading(false)
    if (res.ok) {
      setSent({ name: form.name.trim(), email: form.email.trim() })
      window.scrollTo(0, 0)
      // le compte attend la validation : on referme la session, il se reconnectera ensuite
      await clubLogout()
    }
    else setError(res.error)
  }

  const onGoogle = async () => {
    setError(null)
    const res = await clubLoginWithGoogle()
    if (!res.ok && res.error !== 'cancelled') setError(res.error)
  }


  return (
    <ClubAuthShell
      wide
      headline={
        <ol className="flex flex-col gap-7">
          {STEPS.map(([n, t, d], i) => (
            <motion.li
              key={n}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + i * 0.1, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-[48px_1fr] gap-2"
            >
              <span className="caption-mono text-tatami">{n}</span>
              <span>
                <span className="block text-[24px] leading-tight tracking-[-0.02em]">{t}</span>
                <span className="mt-1 block text-chalk/50">{d}</span>
              </span>
            </motion.li>
          ))}
        </ol>
      }
    >
      <motion.form
        onSubmit={onSubmit}
        noValidate
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="flex w-full max-w-[620px] flex-col gap-10"
      >
        <div>
          <p className="caption-mono text-tatami">Espace club</p>
          <h1 className="mt-3 text-[40px] leading-none tracking-[-0.03em] md:text-[52px]">Inscrire mon club</h1>
          <p className="mt-4 max-w-[480px] text-chalk/55">
            Chaque compte est vérifié avant d’être activé : tu reçois l’accès à ton espace dès qu’on a validé.
          </p>
        </div>

        {!firebaseEnabled && (
          <p className="rounded-tag border border-belt/50 p-4 text-[14px] text-belt">L’espace club nécessite Firebase (voir README).</p>
        )}

        <fieldset className="flex flex-col gap-8">
          <legend className="mb-6 caption-mono text-chalk/60">Le club</legend>
          {/* champ piège anti-robots : invisible pour un humain */}
          <input {...guard.trapProps} />
          <div className="grid gap-8 md:grid-cols-2">
            <LineInput label="Nom du club" required maxLength={LIMITS.name} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Gracie Barra Lyon" />
            <LineInput
              label="Responsable"
              required
              maxLength={LIMITS.name}
              autoComplete="name"
              value={form.contactName}
              onChange={(e) => set('contactName', e.target.value)}
              placeholder="Prénom Nom"
            />
            <LineInput label="Ville" required maxLength={LIMITS.city} value={form.city} onChange={(e) => set('city', e.target.value)} />
            <DepartmentCombobox
              required
              value={form.departmentCode}
              onChange={(code) => set('departmentCode', code)}
              invalid={bad('departmentCode')}
            />
            <LineInput label="Téléphone" type="tel" autoComplete="tel" maxLength={LIMITS.phone} aria-invalid={bad('phone') || undefined} value={form.phone ?? ''} onChange={(e) => set('phone', e.target.value)} />
            <LineInput label="Instagram" maxLength={60} aria-invalid={bad('instagram') || undefined} value={form.instagram ?? ''} onChange={(e) => set('instagram', e.target.value)} placeholder="@club" />
            <LineInput
              className="md:col-span-2"
              label="Site web"
              type="url"
              maxLength={LIMITS.url}
              aria-invalid={bad('website') || undefined}
              value={form.website ?? ''}
              onChange={(e) => set('website', e.target.value)}
              placeholder="https://"
            />
            <LineInput
              className="md:col-span-2"
              label="Un mot pour nous"
              hint="facultatif"
              maxLength={LIMITS.message}
              value={form.message ?? ''}
              onChange={(e) => set('message', e.target.value)}
              placeholder="Affiliation, nombre d’adhérents, lien vers une page officielle…"
            />
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-6">
          <legend className="mb-6 caption-mono text-chalk/60">Ton compte</legend>
          {user ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-tag border hairline bg-carbon px-4 py-3 text-[15px]">
              <span>
                Connecté : <span className="text-tatami">{user.email}</span>
              </span>
              <button type="button" onClick={() => clubLogout()} className="caption-mono text-chalk/45 hover:text-chalk">
                Changer de compte
              </button>
            </div>
          ) : (
            <>
              <GoogleButton onClick={onGoogle} disabled={loading || !firebaseEnabled}>
                Utiliser mon compte Google
              </GoogleButton>
              <Divider>ou crée un mot de passe</Divider>
              <div className="grid gap-8 md:grid-cols-2">
                <LineInput label="E-mail" type="email" autoComplete="email" required maxLength={LIMITS.email} value={form.email} onChange={(e) => set('email', e.target.value)} />
                <LineInput
                  label="Mot de passe"
                  hint="10 caractères, lettres + chiffres"
                  maxLength={LIMITS.password}
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </>
          )}
        </fieldset>

        <label className="flex cursor-pointer items-start gap-3 text-[15px] text-chalk/70">
          <input type="checkbox" checked={certify} onChange={(e) => setCertify(e.target.checked)} className="mt-1 size-4 accent-[#c6f432]" />
          <span className={clsx(bad('certify') && 'text-belt')}>
            Je représente ce club, j’accepte que ses infos et ses open mats soient publiés sur Où Rouler, ainsi que les{' '}
            <Link to="/conditions-utilisation" target="_blank" className="underline underline-offset-2 hover:text-tatami">conditions d’utilisation</Link>{' '}
            et la{' '}
            <Link to="/confidentialite" target="_blank" className="underline underline-offset-2 hover:text-tatami">politique de confidentialité</Link>.
          </span>
        </label>

        <div className="flex flex-col gap-4">
          {touched && !valid && (
            <p className="text-[14px] text-belt">
              {errors.password && !user ? `Mot de passe : ${passwordProblem(password, form.email)}. ` : ''}
              {errors.phone ? 'Téléphone invalide. ' : ''}
              {errors.website ? 'Site web invalide (adresse en https://…). ' : ''}
              {errors.instagram ? 'Compte Instagram invalide. ' : ''}
              {errors.email ? 'E-mail invalide. ' : ''}
              {errors.name || errors.contactName || errors.city || errors.departmentCode ? 'Il manque des champs obligatoires.' : ''}
            </p>
          )}
          {blocked && (
            <p role="alert" className="text-[14px] text-belt">
              {blocked}
            </p>
          )}
          {error && (
            <p role="alert" className="text-[14px] text-belt">
              {CLUB_ERRORS[error]}
              {error === 'email-in-use' && (
                <>
                  {' '}
                  <Link to="/club/connexion" className="underline">
                    Se connecter
                  </Link>
                </>
              )}
            </p>
          )}
          <button
            type="submit"
            disabled={loading || !firebaseEnabled}
            className="group flex items-center justify-between rounded-tag bg-tatami px-5 py-4 label-mono text-void transition-colors hover:bg-tatami/90 disabled:opacity-50"
          >
            {loading ? 'Envoi…' : 'Envoyer ma demande'}
            <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </button>
          <p className="caption-mono text-chalk/40">
            Déjà inscrit ?{' '}
            <Link to="/club/connexion" className="text-chalk hover:text-tatami">
              Se connecter
            </Link>
          </p>
        </div>
      </motion.form>
    </ClubAuthShell>
  )
}

/** Confirmation après l'envoi : le compte doit être validé par un admin. */
function SentScreen({ name, email }: { name: string; email: string }) {
  return (
    <ClubAuthShell
      headline={
        <p className="max-w-[460px] text-[48px] leading-[1.02] tracking-[-0.03em]">
          Bienvenue sur les <span className="text-tatami">tatamis</span>.
        </p>
      }
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="flex w-full max-w-[460px] flex-col gap-8"
        role="status"
      >
        <span className="caption-mono text-[#FFB000]">
          <span aria-hidden className="mr-2 inline-block size-[6px] animate-pulse bg-current" />
          Demande envoyée · en attente de validation
        </span>
        <h1 className="text-[40px] leading-[1.02] tracking-[-0.03em] md:text-[48px]">
          Merci, <span className="text-tatami">{name}</span> est bien inscrit.
        </h1>
        <div className="flex flex-col gap-4 text-[17px] leading-relaxed text-chalk/60">
          <p>
            Un administrateur doit maintenant <span className="text-chalk">valider ton compte</span> avant que tu puisses publier tes open
            mats. On vérifie chaque club, en général sous 48 h.
          </p>
          <p>
            Une fois validé, connecte-toi avec <span className="text-chalk">{email}</span> pour accéder à ton espace club.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            to="/club/connexion"
            className="group flex flex-1 items-center justify-between rounded-tag bg-tatami px-5 py-4 label-mono text-void transition-colors hover:bg-tatami/90"
          >
            Se connecter
            <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </Link>
          <Link
            to="/"
            className="flex flex-1 items-center justify-center rounded-tag border border-chalk/30 px-5 py-4 label-mono text-chalk transition-colors hover:bg-slate"
          >
            Revenir au site
          </Link>
        </div>
      </motion.div>
    </ClubAuthShell>
  )
}
