import clsx from 'clsx'
import { takeIdleFlag } from '@/lib/security'
import { motion } from 'motion/react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { clubLogin, clubLoginWithGoogle, clubLogout, resetClubPassword, useClubAuth, type ClubAuthError } from '@/lib/club-auth'
import { firebaseEnabled } from '@/lib/firebase'
import { CLUB_ERRORS, ClubAuthShell, Divider, GoogleButton, LineInput } from './components/ClubAuthShell'
import { useSeo } from '@/lib/seo'

export function ClubLoginPage() {
  useSeo({ title: 'Connexion club', noindex: true })
  const { ready, user, club } = useClubAuth()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/club'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<ClubAuthError | null>(null)
  const [info, setInfo] = useState<string | null>(() =>
    takeIdleFlag('club') ? 'Session fermée après 2 h d’inactivité. Reconnecte-toi.' : null,
  )
  const [shake, setShake] = useState(0)

  useEffect(() => {
    document.title = 'Connexion club — Où Rouler'
  }, [])

  // déjà connecté avec un club : direct vers l'espace club
  if (ready && user && club) return <Navigate to={from} replace />
  // connecté mais sans club (ex. compte admin) : on le dit au lieu de renvoyer vers l'inscription
  const noClub = ready && user && !club

  const done = (res: { ok: true } | { ok: false; error: ClubAuthError }) => {
    setLoading(false)
    if (!res.ok && res.error !== 'cancelled') {
      setError(res.error)
      setShake((n) => n + 1)
    }
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setError(null)
    setInfo(null)
    done(await clubLogin(email, password))
  }

  const onGoogle = async () => {
    setLoading(true)
    setError(null)
    done(await clubLoginWithGoogle())
  }

  const onReset = async () => {
    if (!email.trim()) return setInfo('Indique ton e-mail ci-dessus, puis clique à nouveau.')
    const res = await resetClubPassword(email)
    setInfo(res.ok ? 'Si un compte existe, un e-mail de réinitialisation vient de partir.' : CLUB_ERRORS[res.error])
  }

  return (
    <ClubAuthShell
      headline={
        <p className="max-w-[460px] text-[48px] leading-[1.02] tracking-[-0.03em]">
          Ton club, tes <span className="text-tatami">open mats</span>, tes inscrits.
        </p>
      }
    >
      <motion.form
        key={shake}
        onSubmit={onSubmit}
        initial={shake ? { x: 0 } : { opacity: 0, y: 16 }}
        animate={shake ? { x: [0, -10, 10, -6, 6, 0] } : { opacity: 1, y: 0 }}
        transition={shake ? { duration: 0.4 } : { duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="flex w-full max-w-[400px] flex-col gap-10"
      >
        <div>
          <p className="caption-mono text-tatami">Espace club</p>
          <h1 className="mt-3 text-[40px] leading-none tracking-[-0.03em]">Connexion</h1>
          <p className="mt-4 text-chalk/55">Publie tes open mats et retrouve qui vient rouler.</p>
        </div>

        {noClub ? (
          <div className="flex flex-col gap-5 rounded-card border hairline bg-carbon p-5">
            <p className="text-[15px] text-chalk/70">
              Tu es connecté avec <span className="text-chalk">{user.email}</span>, mais ce compte n’a pas d’espace club.
            </p>
            <div className="flex flex-col gap-3">
              <Link to="/club/inscription" className="rounded-tag bg-tatami px-4 py-3 text-center label-mono text-void hover:bg-tatami/90">
                Inscrire un club avec ce compte
              </Link>
              <button
                type="button"
                onClick={() => clubLogout()}
                className="rounded-tag border border-chalk/30 px-4 py-3 label-mono text-chalk transition-colors hover:bg-slate"
              >
                Utiliser un autre compte
              </button>
            </div>
          </div>
        ) : !firebaseEnabled ? (
          <p className="rounded-tag border border-belt/50 p-4 text-[14px] text-belt">L’espace club nécessite Firebase (voir README).</p>
        ) : (
          <>
            <div className="flex flex-col gap-6">
              <GoogleButton onClick={onGoogle} disabled={loading}>
                Continuer avec Google
              </GoogleButton>
              <Divider>ou par e-mail</Divider>
            </div>
            <div className="flex flex-col gap-8">
              <LineInput label="E-mail" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
              <div className="flex flex-col gap-2">
                <LineInput
                  label="Mot de passe"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button type="button" onClick={onReset} className="self-end caption-mono text-chalk/40 hover:text-chalk">
                  Mot de passe oublié ?
                </button>
              </div>
            </div>

            <p role="alert" className={clsx('-mt-4 min-h-5 text-[14px]', error ? 'text-belt' : 'text-chalk/60')}>
              {error ? CLUB_ERRORS[error] : info}
            </p>

            <button
              type="submit"
              disabled={loading}
              className="group -mt-4 flex items-center justify-between rounded-tag border border-belt px-5 py-4 label-mono text-belt transition-colors hover:bg-belt/10 disabled:opacity-60"
            >
              {loading ? 'Connexion…' : 'Se connecter'}
              <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
                →
              </span>
            </button>
          </>
        )}

        <div className="flex flex-col gap-3 border-t hairline pt-6">
          <p className="text-chalk/55">Ton club n’a pas encore d’espace ?</p>
          <Link to="/club/inscription" className="self-start label-mono text-tatami hover:underline">
            Inscrire mon club →
          </Link>
        </div>
        <Link to="/" className="self-start caption-mono text-chalk/40 hover:text-chalk">
          ← Retour au site
        </Link>
      </motion.form>
    </ClubAuthShell>
  )
}
