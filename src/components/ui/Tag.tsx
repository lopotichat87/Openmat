import clsx from 'clsx'
import type { ReactNode } from 'react'

export function Tag({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'accent'; className?: string }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-tag border px-2 py-1 caption-mono',
        tone === 'accent' ? 'border-tatami/60 text-tatami' : 'hairline text-chalk/80',
        className,
      )}
    >
      {children}
    </span>
  )
}

/** Label mono précédé d'un petit carré d'accent ("■ POURQUOI"). */
export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={clsx('flex items-center gap-3 label-mono text-chalk/80', className)}>
      <span aria-hidden className="size-[6px] bg-tatami" />
      {children}
    </p>
  )
}
