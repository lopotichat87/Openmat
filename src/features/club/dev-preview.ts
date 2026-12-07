import { isoDay, sessionId, upcomingSessions } from '@/lib/sessions'
import type { Club, OpenMat, OpenMatInput, Registration } from '@/lib/types'

/**
 * DÉVELOPPEMENT UNIQUEMENT : aperçu de l'espace club avec des données
 * d'exemple, sans compte ni Firebase (vérifier les écrans, le responsive).
 * Activer : localStorage.setItem('openmat:club-preview', '1') puis /club.
 * Absent du build de production (import.meta.env.DEV).
 */
export const clubPreviewEnabled = () => {
  if (!import.meta.env.DEV) return false
  try {
    return localStorage.getItem('openmat:club-preview') === '1'
  } catch {
    return false
  }
}

export const PREVIEW_CLUB: Club = {
  uid: 'preview',
  name: 'Académie de Jiu-Jitsu Brésilien de Saint-Ouen-sur-Seine',
  contactName: 'Camille Démo',
  email: 'contact-tres-long-pour-tester@academie-jjb-saint-ouen.example',
  city: 'Saint-Ouen-sur-Seine',
  departmentCode: '93',
  status: 'approved',
  createdAt: '2026-11-20T10:00:00.000Z',
}

const base = {
  club: PREVIEW_CLUB.name,
  address: '12 rue des Rosiers',
  city: 'Saint-Ouen-sur-Seine',
  postalCode: '93400',
  departmentCode: '93',
  disciplines: ['jjb', 'grappling'],
  attire: 'mixed',
  level: 'all',
  price: 0,
  description: 'Open mat ouvert à tous les clubs.',
  contact: {},
  clubUid: 'preview',
  updatedAt: '2026-12-05T10:00:00.000Z',
} as const

const today = new Date()
const inDays = (n: number) => isoDay(new Date(today.getFullYear(), today.getMonth(), today.getDate() + n))

export const PREVIEW_MATS: OpenMat[] = [
  {
    ...base,
    disciplines: [...base.disciplines],
    id: 'demo-1',
    slug: 'demo-dimanche',
    title: 'Open mat du dimanche matin — tous niveaux, Gi et No-Gi',
    status: 'published',
    schedules: [{ day: 'dimanche', start: '10:30', end: '12:30', recurrence: 'weekly' }],
    registration: { enabled: true, capacity: 24, askBelt: true, askPhone: true, question: 'Tu viens de quel club ?' },
  },
  {
    ...base,
    disciplines: ['grappling'],
    id: 'demo-2',
    slug: 'demo-nogi',
    title: 'No-Gi du mercredi',
    attire: 'nogi',
    status: 'published',
    schedules: [
      { day: 'mercredi', start: '19:30', end: '21:00', recurrence: 'weekly' },
      { day: 'samedi', start: '11:00', end: '13:00', recurrence: 'once', date: inDays(9) },
    ],
    registration: { enabled: true, capacity: 0, askBelt: true, askPhone: false },
  },
  {
    ...base,
    disciplines: ['jjb'],
    id: 'demo-3',
    slug: 'demo-masque',
    title: 'Séance compétiteurs',
    status: 'archived',
    schedules: [{ day: 'vendredi', start: '20:00', end: '22:00', recurrence: 'biweekly' }],
    registration: { enabled: false, capacity: 0, askBelt: true, askPhone: false },
  },
]

const NAMES = [
  ['Léa', 'Martin'],
  ['Maximilien-Alexandre', 'de La Rochefoucauld-Montmorency'],
  ['Yanis', 'B.'],
  ['Inès', 'Haddad'],
  ['Tom', ''],
  ['Sofia', 'Nguyen'],
  ['Karim', 'Benali'],
  ['Jade', 'Rousseau'],
  ['Hugo', 'Lefèvre'],
  ['Amina', 'Diallo'],
  ['Lucas', 'Moreau'],
  ['Chloé', 'Petit'],
] as const
const BELTS = ['blanche', 'bleue', 'violette', 'marron', 'noire'] as const

function makeRegistrations(): Registration[] {
  const out: Registration[] = []
  let k = 0
  for (const om of PREVIEW_MATS.filter((o) => o.registration?.enabled)) {
    for (const s of upcomingSessions(om, { max: 3 })) {
      for (let j = 0; j < 5; j++, k++) {
        const [firstName, lastName] = NAMES[k % NAMES.length]
        out.push({
          id: `r${k}`,
          openMatId: om.id,
          openMatTitle: om.title,
          clubUid: 'preview',
          sessionId: sessionId(om.id, s.date, s.start),
          date: s.date,
          start: s.start,
          kind: j % 4 === 3 ? 'interested' : 'going',
          firstName,
          lastName: lastName || undefined,
          email: k === 1 ? 'maximilien.alexandre.delarochefoucauld@exemple-tres-long.fr' : `${firstName.toLowerCase()}@exemple.fr`,
          phone: om.registration?.askPhone ? '06 12 34 56 78' : undefined,
          belt: BELTS[k % BELTS.length],
          answer: om.registration?.question ? (k % 3 === 0 ? 'Team Paris Ouest, on sera trois de plus' : undefined) : undefined,
          createdAt: new Date(Date.now() - k * 47 * 60_000).toISOString(),
          seen: k > 3,
          status: k === 6 ? 'cancelled' : 'confirmed',
        })
      }
    }
  }
  return out
}

export const PREVIEW_REGISTRATIONS = makeRegistrations()

/** Repository factice : garde les modifications en mémoire. */
export function previewRepo(mats: OpenMat[], onChange: () => void) {
  return {
    async list() {
      return mats
    },
    async getById(id: string) {
      return mats.find((m) => m.id === id)
    },
    async create(input: OpenMatInput) {
      const om = { ...input, id: `demo-${mats.length + 1}`, slug: 'demo', status: input.status ?? 'published', updatedAt: new Date().toISOString(), clubUid: 'preview' } as OpenMat
      mats.push(om)
      onChange()
      return om
    },
    async update(id: string, patch: Partial<OpenMatInput>) {
      const i = mats.findIndex((m) => m.id === id)
      if (i < 0) return undefined
      mats[i] = { ...mats[i], ...patch } as OpenMat
      onChange()
      return mats[i]
    },
    async remove(id: string) {
      mats.splice(mats.findIndex((m) => m.id === id), 1)
      onChange()
    },
    async restore(om: OpenMat) {
      mats.push(om)
      onChange()
    },
  }
}
