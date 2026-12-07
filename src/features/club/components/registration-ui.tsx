import clsx from 'clsx'
import type { Belt, Registration } from '@/lib/types'

export const BELTS: { id: Belt; label: string; color: string }[] = [
  { id: 'blanche', label: 'Blanche', color: '#EEE9DF' },
  { id: 'bleue', label: 'Bleue', color: '#2F6BFF' },
  { id: 'violette', label: 'Violette', color: '#8B4DFF' },
  { id: 'marron', label: 'Marron', color: '#8A5A33' },
  { id: 'noire', label: 'Noire', color: '#0D0D0C' },
]

export function BeltChip({ belt, className }: { belt?: Belt; className?: string }) {
  const b = BELTS.find((x) => x.id === belt)
  if (!b) return <span className={clsx('caption-mono text-chalk/30', className)}>—</span>
  return (
    <span className={clsx('inline-flex items-center gap-2 text-[14px]', className)}>
      <span
        aria-hidden
        className="h-[8px] w-[22px] rounded-[2px] ring-1 ring-chalk/25"
        style={{ background: b.color, boxShadow: b.id === 'noire' ? 'inset -6px 0 0 #FF4B2B' : 'inset -6px 0 0 #0D0D0C' }}
      />
      {b.label}
    </span>
  )
}

export function KindBadge({ kind, cancelled }: { kind: Registration['kind']; cancelled?: boolean }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-tag border px-2 py-1 caption-mono',
        cancelled ? 'hairline text-chalk/40 line-through' : kind === 'going' ? 'border-tatami/60 text-tatami' : 'border-[#FFB000]/60 text-[#FFB000]',
      )}
    >
      {kind === 'going' ? 'Inscrit' : 'Intéressé'}
    </span>
  )
}

export const fullName = (r: Pick<Registration, 'firstName' | 'lastName'>) => [r.firstName, r.lastName].filter(Boolean).join(' ')

const rel = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' })
/** « il y a 5 min », « hier »… */
export function ago(iso: string) {
  const s = (new Date(iso).getTime() - Date.now()) / 1000
  const abs = Math.abs(s)
  if (abs < 60) return 'à l’instant'
  if (abs < 3600) return rel.format(Math.round(s / 60), 'minute')
  if (abs < 86400) return rel.format(Math.round(s / 3600), 'hour')
  return rel.format(Math.round(s / 86400), 'day')
}
