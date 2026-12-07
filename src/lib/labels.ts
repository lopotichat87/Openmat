import type { Attire, Discipline, Level, Schedule, Weekday } from '@/lib/types'

export const ATTIRE_LABEL: Record<Attire, string> = { gi: 'Gi', nogi: 'No-Gi', mixed: 'Gi + No-Gi' }

export const DISCIPLINE_LABEL: Record<Discipline, string> = {
  jjb: 'Jiu-jitsu brésilien',
  grappling: 'Grappling',
  'luta-livre': 'Luta livre',
  'submission-wrestling': 'Submission wrestling',
}

export const LEVEL_LABEL: Record<Level, string> = {
  all: 'Tous niveaux',
  intermediate: 'Intermédiaire',
  advanced: 'Confirmé',
}

export const WEEKDAYS: Weekday[] = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']

const RECURRENCE_LABEL: Record<Schedule['recurrence'], string> = {
  weekly: 'chaque semaine',
  biweekly: 'une semaine sur deux',
  monthly: 'une fois par mois',
  once: 'date unique',
}

const onceFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** « 2026-12-12 » -> date locale (sans décalage de fuseau). */
export const parseDay = (date: string) => {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Jour de la semaine d'une date YYYY-MM-DD. */
export const weekdayOf = (date: string): Weekday => WEEKDAYS[(parseDay(date).getDay() + 6) % 7]

export const formatSchedule = (s: Schedule) =>
  `${s.recurrence === 'once' && s.date ? capitalize(onceFmt.format(parseDay(s.date))) : capitalize(s.day)} · ${s.start.replace(':', 'h')}–${s.end.replace(':', 'h')}`

export const formatRecurrence = (s: Schedule) => RECURRENCE_LABEL[s.recurrence]

export const formatPrice = (p: number) => (p === 0 ? 'Gratuit' : `${p} €`)
