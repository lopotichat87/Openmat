import clsx from 'clsx'
import { takeIdleFlag } from '@/lib/security'
import { motion } from 'motion/react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { ParticleField } from '@/components/effects/ParticleField'
import { PasswordToggle } from '@/components/ui/PasswordToggle'
import { authConfigured, authMode, login, loginWithGoogle, useAdminSession, useAuthReady, type LoginError } from '@/lib/auth'
import { useSeo } from '@/lib/seo'

const EASE = [0.16, 1, 0.3, 1] as const

const ERRORS: Record<LoginError, string> = {
  invalid: 'E-mail ou mot de passe incorrect.',
  'not-admin': 'Ce compte existe mais n’a pas les droits admin.',
  'rate-limited': 'Trop de tentatives. Réessaie dans quelques minutes.',
  network: 'Connexion impossible : vérifie ta connexion internet.',
  config: 'Cette méthode de connexion n’est pas activée sur le projet Firebase.',
  cancelled: 'Connexion annulée.',
}

function Input({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="group flex flex-col gap-3">
      <span className="caption-mono text-chalk/50">{label}</span>
      <span className="relative block">
        <input
          {...props}
          className="peer w-full border-b hairline bg-transparent pb-3 text-[20px] text-chalk outline-none placeholder:text-chalk/20 [&[type=password]]:pr-10 [&[type=text]]:pr-10"
        />
        <span
          aria-hidden
          className="absolute bottom-0 left-0 h-px w-full origin-left scale-x-0 bg-tatami transition-transform duration-500 ease-out-expo peer-focus:scale-x-100"
        />
      </span>
    </label>
  )
}

export function AdminLoginPage() {
  useSeo({ title: 'Connexion admin', noindex: true })
  const session = useAdminSession()
  const ready = useAuthReady()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/admin'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<LoginError | null>(null)
  const [shake, setShake] = useState(0)
  const [expired] = useState(() => takeIdleFlag('admin'))

  useEffect(() => {
    document.title = 'Connexion — Back-office Où Rouler'
  }, [])

  if (ready && session) return <Navigate to={from} replace />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setError(null)
    const res = await login(email, password)
    setLoading(false)
    if (res.ok) navigate(from, { replace: true })
    else {
      setError(res.error)
      setShake((n) => n + 1)
    }
  }

  const onGoogle = async () => {
    if (loading) return
    setLoading(true)
    setError(null)
    const res = await loginWithGoogle()
    setLoading(false)
    if (res.ok) navigate(from, { replace: true })
    else {
      setError(res.error)
      if (res.error !== 'cancelled') setShake((n) => n + 1)
    }
  }

  return (
    <div className="grid min-h-svh grid-cols-1 bg-void text-chalk lg:grid-cols-[1.1fr_1fr]">
      {/* visuel */}
      <div className="relative hidden overflow-hidden border-r hairline lg:sticky lg:top-0 lg:block lg:h-svh lg:self-start">
        <ParticleField className="absolute inset-0 h-full w-full opacity-70" density={70} />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link to="/" className="flex items-center gap-2 font-mono text-[12px] tracking-[0.1em] uppercase">
            <span className="grid grid-cols-2 gap-[2px]">
              <span className="size-[6px] bg-tatami" />
              <span className="size-[6px] bg-chalk" />
              <span className="size-[6px] bg-chalk" />
              <span className="size-[6px] bg-chalk/35" />
            </span>
            Où Rouler
          </Link>
          <p className="max-w-[460px] text-[48px] leading-[1.02] tracking-[-0.03em]">
            Le <span className="text-tatami">back-office</span> des tatamis de France.
          </p>
        </div>
      </div>

      {/* formulaire */}
      <div className="flex items-center justify-center px-6 py-16">
        <motion.form
          key={shake}
          onSubmit={onSubmit}
          initial={shake ? { x: 0 } : { opacity: 0, y: 16 }}
          animate={shake ? { x: [0, -10, 10, -6, 6, 0] } : { opacity: 1, y: 0 }}
          transition={shake ? { duration: 0.4 } : { duration: 0.8, ease: EASE }}
          className="flex w-full max-w-[400px] flex-col gap-10"
        >
          <div>
            <p className="caption-mono text-tatami">Espace admin</p>
            <h1 className="mt-3 text-[40px] leading-none tracking-[-0.03em]">Connexion</h1>
            <p className="mt-4 text-chalk/55">Valide les clubs, ajoute, modifie ou retire les open mats.</p>
          </div>

          {!authConfigured() && (
            <p className="rounded-tag border border-belt/50 p-4 text-[14px] text-belt">
              Aucun identifiant admin n’est configuré. Renseigne VITE_ADMIN_EMAIL et VITE_ADMIN_PASSWORD (voir .env.example).
            </p>
          )}
          {authMode === 'local' && authConfigured() && (
            <p className="-mt-4 caption-mono text-chalk/35">Mode local · Firebase non configuré</p>
          )}

          {authMode === 'firebase' && (
            <div className="flex flex-col gap-6">
              <button
                type="button"
                onClick={onGoogle}
                disabled={loading}
                className="flex items-center justify-center gap-3 rounded-tag border hairline bg-carbon px-5 py-4 text-[15px] transition-colors hover:border-chalk/40 hover:bg-graphite disabled:opacity-60"
              >
                <svg aria-hidden viewBox="0 0 48 48" className="size-5">
                  <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                  <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                  <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                  <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
                </svg>
                Continuer avec Google
              </button>
              <div className="flex items-center gap-4 caption-mono text-chalk/35">
                <span className="h-px flex-1 bg-chalk/15" />
                ou par e-mail
                <span className="h-px flex-1 bg-chalk/15" />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-8">
            <Input
              label="E-mail"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="toi@exemple.fr"
            />
            <div className="relative">
              <Input
                label="Mot de passe"
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
              <PasswordToggle shown={show} onToggle={() => setShow((s) => !s)} className="absolute right-0 bottom-2" />
            </div>
          </div>

          <p
            role="alert"
            className={clsx('-mt-4 min-h-5 text-[14px] transition-opacity', error ? 'text-belt' : 'text-chalk/60', error || expired ? 'opacity-100' : 'opacity-0')}
          >
            {error ? ERRORS[error] : expired ? 'Session fermée après 30 min d’inactivité. Reconnecte-toi.' : ''}
          </p>

          <button
            type="submit"
            disabled={loading}
            className="group -mt-4 flex items-center justify-between rounded-tag border border-belt px-5 py-4 label-mono text-belt transition-colors hover:bg-belt/10 disabled:opacity-60"
          >
            {loading ? 'Connexion…' : 'Se connecter'}
            <span aria-hidden className={clsx('transition-transform duration-300', loading ? 'animate-pulse' : 'group-hover:translate-x-1')}>
              →
            </span>
          </button>

          <Link to="/" className="self-start caption-mono text-chalk/40 hover:text-chalk">
            ← Retour au site
          </Link>
        </motion.form>
      </div>
    </div>
  )
}
