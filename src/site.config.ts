/** Réglages globaux du site — à adapter avant la mise en ligne. */
export const SITE = {
  name: 'Où Rouler',
  /** Adresse qui reçoit les propositions d'open mats (en attendant la partie admin). */
  contactEmail: 'contact@ourouler.fr',
  instagram: 'https://instagram.com',
}

/**
 * Informations légales (mentions légales, confidentialité).
 * Une adresse ou un SIRET vide n'est pas affiché : un éditeur particulier peut
 * garder son adresse confidentielle s'il l'a communiquée à l'hébergeur (LCEN, art. 6).
 */
export const LEGAL = {
  /** Personne (ou société) qui édite le site. */
  editor: 'Adel Loukal',
  /** « Particulier », « Entrepreneur individuel », « SAS au capital de … »… */
  editorStatus: 'Particulier',
  address: '',
  siret: '',
  publicationDirector: 'Adel Loukal',
  email: SITE.contactEmail,
  host: {
    name: 'Vercel Inc.',
    address: '440 N Barranca Ave #4133, Covina, CA 91723, États-Unis',
    url: 'https://vercel.com',
  },
  /** Date affichée en haut des pages légales. */
  updatedAt: '7 décembre 2026',
}
