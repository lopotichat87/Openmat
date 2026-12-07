import clsx from 'clsx'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ParticleField } from '@/components/effects/ParticleField'
import { PasswordToggle } from '@/components/ui/PasswordToggle'

/** Mise en page des pages connexion / inscription club : visuel à gauche, formulaire à droite. */
export function ClubAuthShell({ children, headline, wide }: { children: ReactNode; headline: ReactNode; wide?: boolean }) {
  return (
    <div className={clsx('grid min-h-svh grid-cols-1 bg-void text-chalk', wide ? 'lg:grid-cols-[0.8fr_1.2fr]' : 'lg:grid-cols-[1.1fr_1fr]')}>
      {/* colonne visuelle fixée pendant le scroll du formulaire */}
      <div className="relative hidden overflow-hidden border-r hairline lg:sticky lg:top-0 lg:block lg:h-svh lg:self-start">
        <ParticleField className="absolute inset-0 h-full w-full opacity-60" density={60} rgb={[238, 233, 223]} />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link to="/" className="flex items-center gap-2 font-mono text-[12px] tracking-[0.1em] uppercase">
            <span className="grid grid-cols-2 gap-[2px]">
              <span className="size-[6px] bg-tatami" />
              <span className="size-[6px] bg-chalk" />
              <span className="size-[6px] bg-chalk" />
              <span className="size-[6px] bg-chalk/35" />
            </span>
            Où Rouler <span className="text-chalk/40">/ clubs</span>
          </Link>
          <div className="relative">{headline}</div>
        </div>
      </div>
      <div className="flex items-start justify-center px-6 py-16 lg:items-center">{children}</div>
    </div>
  )
}

export function LineInput({ label, hint, className, type, ...props }: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [shown, setShown] = useState(false)
  const isPassword = type === 'password'
  return (
    <label className={clsx('group flex flex-col gap-3', className)}>
      <span className="flex justify-between caption-mono text-chalk/50">
        <span>
          {label} {props.required && <span className="text-belt">*</span>}
        </span>
        {hint && <span className="normal-case tracking-normal text-chalk/30">{hint}</span>}
      </span>
      <span className="relative block">
        <input
          {...props}
          type={isPassword && shown ? 'text' : type}
          className={clsx(
            'peer w-full border-b hairline bg-transparent pb-3 text-[18px] text-chalk outline-none placeholder:text-chalk/20 read-only:text-chalk/50',
            isPassword && 'pr-10',
          )}
        />
        {isPassword && <PasswordToggle shown={shown} onToggle={() => setShown((v) => !v)} className="absolute right-0 bottom-2" />}
        <span
          aria-hidden
          className="absolute bottom-0 left-0 h-px w-full origin-left scale-x-0 bg-tatami transition-transform duration-500 ease-out-expo peer-focus:scale-x-100"
        />
      </span>
    </label>
  )
}

export function GoogleButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex items-center justify-center gap-3 rounded-tag border hairline bg-carbon px-5 py-4 text-[15px] transition-colors hover:border-chalk/40 hover:bg-graphite disabled:opacity-60"
    >
      <svg aria-hidden viewBox="0 0 48 48" className="size-5">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      {children}
    </button>
  )
}

export const CLUB_ERRORS = {
  invalid: 'E-mail ou mot de passe incorrect.',
  'email-in-use': 'Un compte existe déjà avec cet e-mail : connecte-toi.',
  'weak-password': 'Mot de passe trop faible : 10 caractères minimum, avec au moins une lettre et un chiffre.',
  'rate-limited': 'Trop de tentatives. Réessaie dans quelques minutes.',
  network: 'Connexion impossible : vérifie ta connexion internet.',
  config: 'Cette méthode de connexion n’est pas disponible.',
  cancelled: 'Connexion annulée.',
  unknown: 'Une erreur est survenue. Réessaie.',
} as const

export const Divider = ({ children }: { children: ReactNode }) => (
  <div className="flex items-center gap-4 caption-mono text-chalk/35">
    <span className="h-px flex-1 bg-chalk/15" />
    {children}
    <span className="h-px flex-1 bg-chalk/15" />
  </div>
)
