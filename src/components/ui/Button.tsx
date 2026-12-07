import clsx from 'clsx'
import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'

type Variant = 'action' | 'chip'

const base =
  'group inline-flex items-center gap-2 rounded-tag label-mono transition-colors duration-300 ease-out-expo whitespace-nowrap'
const variants: Record<Variant, string> = {
  // CTA principal : contour rouge ceinture, jamais rempli
  action: 'border border-belt text-belt px-5 py-3 hover:bg-belt/10',
  // bouton neutre sur surface (comme "SEE ALL COMPANIES")
  chip: 'bg-slate text-chalk px-4 py-2.5 hover:bg-iron',
}

function Arrow() {
  return (
    <span aria-hidden className="text-belt transition-transform duration-300 ease-out-expo group-hover:translate-x-1">
      →
    </span>
  )
}

interface CommonProps {
  variant?: Variant
  arrow?: boolean
  children: ReactNode
  className?: string
}

export function ButtonLink({
  variant = 'action',
  arrow = true,
  className,
  children,
  ...rest
}: CommonProps & ComponentProps<typeof Link>) {
  return (
    <Link className={clsx(base, variants[variant], className)} {...rest}>
      {children}
      {arrow && <Arrow />}
    </Link>
  )
}

export function Button({
  variant = 'action',
  arrow = false,
  className,
  children,
  ...rest
}: CommonProps & ComponentProps<'button'>) {
  return (
    <button className={clsx(base, variants[variant], className)} {...rest}>
      {children}
      {arrow && <Arrow />}
    </button>
  )
}
