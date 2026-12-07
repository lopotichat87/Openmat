import clsx from 'clsx'

/** Bouton œil pour afficher / masquer un mot de passe. */
export function PasswordToggle({ shown, onToggle, className }: { shown: boolean; onToggle: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
      aria-pressed={shown}
      title={shown ? 'Masquer' : 'Afficher'}
      className={clsx('grid size-8 place-items-center text-chalk/40 transition-colors hover:text-chalk', className)}
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
        {!shown && <path d="M3 3l18 18" />}
      </svg>
    </button>
  )
}
