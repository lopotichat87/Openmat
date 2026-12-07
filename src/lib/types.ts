/** Modèle de données partagé par le site public et la future partie admin. */

export type Discipline = 'jjb' | 'grappling' | 'luta-livre' | 'submission-wrestling'

/** Gi = avec kimono, No-Gi = sans kimono, mixed = les deux sur le même créneau. */
export type Attire = 'gi' | 'nogi' | 'mixed'

export type Level = 'all' | 'intermediate' | 'advanced'

export type Weekday = 'lundi' | 'mardi' | 'mercredi' | 'jeudi' | 'vendredi' | 'samedi' | 'dimanche'

export interface Region {
  code: string
  slug: string
  name: string
}

export interface Department {
  code: string
  slug: string
  name: string
  regionCode: string
}

export interface Schedule {
  day: Weekday
  /** Format HH:mm */
  start: string
  end: string
  /** Récurrence : chaque semaine, une semaine sur deux, 1er du mois… ou une seule date. */
  recurrence: 'weekly' | 'biweekly' | 'monthly' | 'once'
  /** Date de la séance (YYYY-MM-DD), seulement pour `once` ; `day` en est déduit. */
  date?: string
}

export interface OpenMat {
  id: string
  slug: string
  title: string
  club: string
  address: string
  city: string
  postalCode: string
  departmentCode: string
  /** Position GPS (affichage sur la carte). */
  coords?: { lat: number; lng: number }
  disciplines: Discipline[]
  attire: Attire
  level: Level
  schedules: Schedule[]
  /** Prix du mat fee en euros. 0 = gratuit. */
  price: number
  description: string
  contact?: {
    website?: string
    instagram?: string
  }
  /** Statut de modération : en attente (proposé), publié, ou archivé (refusé / retiré). */
  status: OpenMatStatus
  createdAt?: string
  updatedAt: string
  /** Compte club propriétaire (open mat géré depuis l'espace club). */
  clubUid?: string
  /** Inscriptions en ligne (façon billetterie) : réglées par le club. */
  registration?: RegistrationSettings
  /** Infos laissées par la personne qui a proposé l'open mat (formulaire public). */
  submission?: {
    email?: string
    link?: string
    notes?: string
    submittedAt: string
  }
}

export type OpenMatStatus = 'published' | 'pending' | 'archived'

/** Ce qu'on fournit pour créer ou modifier un open mat (le reste est calculé). */
export type OpenMatInput = Omit<OpenMat, 'id' | 'slug' | 'status' | 'createdAt' | 'updatedAt'> & {
  status?: OpenMatStatus
}

export interface OpenMatFilters {
  q?: string
  region?: string
  department?: string
  attire?: Attire | 'all'
  discipline?: Discipline | 'all'
  day?: Weekday | 'all'
  free?: boolean
}

/* ───────── espace club et inscriptions ───────── */

/** Formulaire d'inscription d'un open mat, tel que le club le configure. */
export interface RegistrationSettings {
  enabled: boolean
  /** Places par séance (pour « je viens »). 0 = illimité. */
  capacity: number
  askBelt: boolean
  askPhone: boolean
  /** Question libre posée aux inscrits (facultative). */
  question?: string
  questionRequired?: boolean
}

export type ClubStatus = 'pending' | 'approved' | 'rejected'

/** Compte club (document openmatClubs/{uid}). */
export interface Club {
  uid: string
  name: string
  contactName: string
  email: string
  phone?: string
  city: string
  departmentCode: string
  website?: string
  instagram?: string
  message?: string
  status: ClubStatus
  createdAt: string
  reviewedAt?: string
}

export type ClubInput = Omit<Club, 'uid' | 'status' | 'createdAt' | 'reviewedAt'>

export type Belt = 'blanche' | 'bleue' | 'violette' | 'marron' | 'noire'

/** « Je viens » (inscrit) ou « ça m'intéresse ». */
export type RegistrationKind = 'going' | 'interested'

/** Une inscription à une séance précise d'un open mat. */
export interface Registration {
  id: string
  openMatId: string
  openMatTitle: string
  clubUid: string
  /** `${openMatId}__${date}-${hhmm}` */
  sessionId: string
  /** YYYY-MM-DD */
  date: string
  /** HH:mm */
  start: string
  kind: RegistrationKind
  firstName: string
  lastName?: string
  email: string
  phone?: string
  belt?: Belt
  answer?: string
  createdAt: string
  /** Déjà vue par le club (sinon : notification). */
  seen: boolean
  status: 'confirmed' | 'cancelled'
}

/** Compteurs publics d'une séance. */
export interface SessionCounts {
  going: number
  interested: number
}
