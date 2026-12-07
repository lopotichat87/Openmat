import { WEEKDAYS } from '@/lib/labels'
import type { OpenMat, RegistrationSettings, Schedule } from '@/lib/types'

/**
 * Séances à venir d'un open mat, calculées à partir de ses créneaux
 * récurrents. Une inscription porte toujours sur une séance précise.
 */
export interface Session {
  /** `${openMatId}__${date}-${hhmm}` : identifiant du compteur Firestore. */
  id: string
  date: string
  start: string
  end: string
  schedule: Schedule
}

export const DEFAULT_REGISTRATION: RegistrationSettings = {
  enabled: false,
  capacity: 0,
  askBelt: true,
  askPhone: false,
}

const pad = (n: number) => String(n).padStart(2, '0')
/** Date locale au format YYYY-MM-DD (pas d'UTC : sinon on change de jour le soir). */
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const sessionId = (openMatId: string, date: string, start: string) => `${openMatId}__${date}-${start.replace(':', '')}`

/** Prochaines séances (aujourd'hui compris si elle n'est pas finie), dans les `days` jours. */
export function upcomingSessions(om: Pick<OpenMat, 'id' | 'schedules'>, { days = 35, max = 6, from = new Date() } = {}): Session[] {
  const out: Session[] = []
  const nowHm = `${pad(from.getHours())}:${pad(from.getMinutes())}`
  for (const s of om.schedules) {
    // date unique : une seule séance, si elle n'est pas passée
    if (s.recurrence === 'once') {
      if (s.date && (s.date > isoDay(from) || (s.date === isoDay(from) && s.end > nowHm)))
        out.push({ id: sessionId(om.id, s.date, s.start), date: s.date, start: s.start, end: s.end, schedule: s })
      continue
    }
    const target = (WEEKDAYS.indexOf(s.day) + 1) % 7 // getDay() : 0 = dimanche
    const first = new Date(from.getFullYear(), from.getMonth(), from.getDate())
    first.setDate(first.getDate() + ((target - first.getDay() + 7) % 7))
    // séance du jour déjà terminée : on passe à la suivante
    if (isoDay(first) === isoDay(from) && s.end <= nowHm) first.setDate(first.getDate() + 7)
    let n = 0
    for (let d = new Date(first); (d.getTime() - from.getTime()) / 864e5 < days; d.setDate(d.getDate() + 7), n++) {
      if (s.recurrence === 'biweekly' && n % 2 === 1) continue
      // « une fois par mois » : le premier jour de ce type du mois
      if (s.recurrence === 'monthly' && d.getDate() > 7) continue
      const date = isoDay(d)
      out.push({ id: sessionId(om.id, date, s.start), date, start: s.start, end: s.end, schedule: s })
    }
  }
  return out.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, max)
}

const dayFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
const longFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
const parse = (date: string) => {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const hm = (t: string) => t.replace(':00', 'h').replace(':', 'h')
/** « sam. 12 déc. » */
export const formatDay = (date: string) => dayFmt.format(parse(date))
/** « samedi 12 décembre » */
export const formatDayLong = (date: string) => longFmt.format(parse(date))
export const isPast = (date: string) => date < isoDay(new Date())
