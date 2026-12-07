import clsx from 'clsx'
import type { OpenMatStatus } from '@/lib/types'

export const STATUS_LABEL: Record<OpenMatStatus, string> = {
  pending: 'À valider',
  published: 'Publié',
  archived: 'Archivé',
}

const TONE: Record<OpenMatStatus, string> = {
  pending: 'border-[#FFB000]/60 text-[#FFB000]',
  published: 'border-tatami/60 text-tatami',
  archived: 'hairline text-chalk/45',
}

export function StatusBadge({ status, className }: { status: OpenMatStatus; className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded-tag border px-2 py-1 caption-mono', TONE[status], className)}>
      <span aria-hidden className={clsx('size-[5px] bg-current', status === 'pending' && 'animate-pulse')} />
      {STATUS_LABEL[status]}
    </span>
  )
}
