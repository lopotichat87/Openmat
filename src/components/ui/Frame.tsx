import clsx from 'clsx'
import type { ReactNode } from 'react'

/** Cadre filaire 1px avec petits carrés d'accent aux quatre coins. */
export function Frame({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div className={clsx('relative border hairline', className)}>
      {(['-left-[3px] -top-[3px]', '-right-[3px] -top-[3px]', '-left-[3px] -bottom-[3px]', '-right-[3px] -bottom-[3px]'] as const).map(
        (pos) => (
          <span key={pos} aria-hidden className={clsx('absolute z-10 size-[6px] bg-tatami', pos)} />
        ),
      )}
      {children}
    </div>
  )
}

/** Ligne de séparation horizontale avec un carré à chaque extrémité. */
export function Rule({ className }: { className?: string }) {
  return (
    <div aria-hidden className={clsx('relative h-px w-full bg-chalk/15', className)}>
      <span className="absolute -left-[3px] -top-[2.5px] size-[6px] bg-tatami" />
      <span className="absolute -right-[3px] -top-[2.5px] size-[6px] bg-tatami" />
    </div>
  )
}
