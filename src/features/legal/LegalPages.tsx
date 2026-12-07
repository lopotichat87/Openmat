import { Link } from 'react-router'
import { useSeo } from '@/lib/seo'
import { legalSeo } from '@/lib/seo-content'
import { LEGAL, SITE } from '@/site.config'
import { LegalLayout, Mail, type LegalSection } from './LegalLayout'

/* ───────────────────────────── Mentions légales ───────────────────────────── */

const MENTIONS: LegalSection[] = [
  {
    id: 'editeur',
    title: 'Éditeur du site',
    body: (
      <>
        <dl>
          <div>
            <dt>Site</dt>
            <dd>{SITE.name}</dd>
          </div>
          <div>
            <dt>Éditeur</dt>
            <dd>
              {LEGAL.editor} — {LEGAL.editorStatus}
            </dd>
          </div>
          {LEGAL.address && (
            <div>
              <dt>Adresse</dt>
              <dd>{LEGAL.address}</dd>
            </div>
          )}
          {LEGAL.siret && (
            <div>
              <dt>SIRET</dt>
              <dd>{LEGAL.siret}</dd>
            </div>
          )}
          <div>
            <dt>Contact</dt>
            <dd>
              <Mail />
            </dd>
          </div>
          <div>
            <dt>Directeur de la publication</dt>
            <dd>{LEGAL.publicationDirector}</dd>
          </div>
        </dl>
        {!LEGAL.address && (
          <p>
            Conformément à l’article 6 de la loi pour la confiance dans l’économie numérique (LCEN), l’éditeur, non
            professionnel, a communiqué ses coordonnées complètes à l’hébergeur.
          </p>
        )}
      </>
    ),
  },
  {
    id: 'hebergement',
    title: 'Hébergement',
    body: (
      <>
        <dl>
          <div>
            <dt>Site</dt>
            <dd>
              {LEGAL.host.name}, {LEGAL.host.address} —{' '}
              <a href={LEGAL.host.url} target="_blank" rel="noreferrer">
                vercel.com
              </a>
            </dd>
          </div>
          <div>
            <dt>Données</dt>
            <dd>
              Google Ireland Ltd (Firebase), Gordon House, Barrow Street, Dublin 4, Irlande —{' '}
              <a href="https://firebase.google.com" target="_blank" rel="noreferrer">
                firebase.google.com
              </a>
            </dd>
          </div>
        </dl>
      </>
    ),
  },
  {
    id: 'contenus',
    title: 'Origine des informations',
    body: (
      <>
        <p>
          {SITE.name} est un annuaire. Les open mats sont publiés par les clubs eux-mêmes ou ajoutés par l’équipe à partir
          d’informations publiques, puis vérifiés avant publication.
        </p>
        <p>
          Horaires, tarifs et conditions d’accès peuvent changer sans que nous en soyons informés.{' '}
          <strong>Avant de te déplacer, vérifie auprès du club</strong> (site, Instagram, téléphone). {SITE.name}{' '}
          n’organise aucune séance et n’est pas responsable de leur déroulement.
        </p>
      </>
    ),
  },
  {
    id: 'signalement',
    title: 'Signaler un contenu',
    body: (
      <>
        <p>
          Une information est fausse, un contenu te semble illicite, ou tu représentes un club qui ne veut plus apparaître
          ? Écris à <Mail /> en indiquant l’adresse de la page et la raison de ta demande. Nous la traitons dans les
          meilleurs délais et, si elle est fondée, retirons ou corrigeons le contenu.
        </p>
      </>
    ),
  },
  {
    id: 'propriete',
    title: 'Propriété intellectuelle',
    body: (
      <>
        <p>
          Le nom {SITE.name}, le logo, la charte graphique, les textes et le code du site appartiennent à leur auteur.
          Toute reproduction sans autorisation est interdite.
        </p>
        <p>
          Les noms, logos et photos des clubs restent la propriété de leurs titulaires ; ils sont affichés avec l’accord
          du club qui les publie, pour l’informer de ses open mats.
        </p>
      </>
    ),
  },
  {
    id: 'liens',
    title: 'Liens externes',
    body: (
      <p>
        Le site renvoie vers des sites et comptes tiers (sites des clubs, Instagram, cartes). Nous ne contrôlons pas leur
        contenu et ne sommes pas responsables de leurs pratiques.
      </p>
    ),
  },
  {
    id: 'droit',
    title: 'Droit applicable',
    body: (
      <p>
        Le site et ces mentions sont soumis au droit français. En cas de litige, une solution amiable sera recherchée en
        priorité ; à défaut, les tribunaux français seront compétents.
      </p>
    ),
  },
]

export function MentionsPage() {
  useSeo(legalSeo('mentions'))
  return (
    <LegalLayout
      title="Mentions *légales*"
      intro={`Qui édite ${SITE.name}, qui l’héberge, et comment nous joindre.`}
      sections={MENTIONS}
    />
  )
}

/* ─────────────────────────── Conditions d’utilisation ─────────────────────────── */

const CGU: LegalSection[] = [
  {
    id: 'objet',
    title: 'Objet',
    body: (
      <>
        <p>
          Ces conditions encadrent l’utilisation de {SITE.name}, l’annuaire des open mats de jiu-jitsu brésilien, de
          grappling et de No-Gi en France. Utiliser le site, c’est les accepter.
        </p>
        <p>
          Le site est <strong>gratuit</strong>, pour les pratiquants comme pour les clubs. Il ne vend rien et n’affiche
          pas de publicité.
        </p>
      </>
    ),
  },
  {
    id: 'role',
    title: 'Le rôle de Où Rouler',
    body: (
      <>
        <p>
          {SITE.name} met en relation des pratiquants et des clubs. Chaque séance est organisée{' '}
          <strong>sous la seule responsabilité du club</strong> qui l’accueille : accès au tatami, encadrement, tarif
          (mat fee), assurance et règles internes.
        </p>
        <p>
          Nous faisons de notre mieux pour que les informations soient exactes, sans pouvoir le garantir. Le site peut
          être interrompu pour maintenance ou en cas de panne, sans indemnité.
        </p>
      </>
    ),
  },
  {
    id: 'inscription-seance',
    title: 'S’inscrire à une séance',
    body: (
      <>
        <p>
          Sur certains open mats, tu peux indiquer que tu viens ou que ça t’intéresse. Tes informations sont alors
          transmises au club, et à lui seul, pour organiser la séance.
        </p>
        <ul>
          <li>Donne des informations exactes : ton vrai prénom, une adresse e-mail valide, ta vraie ceinture.</li>
          <li>Une inscription n’est pas une réservation garantie : le club reste libre d’accepter ou non les visiteurs.</li>
          <li>Tu ne viens plus ? Annule depuis la fiche de l’open mat pour libérer la place.</li>
          <li>Les inscriptions en masse, automatisées ou au nom d’un autre sont interdites.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'securite-tatami',
    title: 'Sécurité sur le tatami',
    body: (
      <>
        <p>
          Les sports de combat comportent un risque de blessure. En participant à un open mat, tu acceptes ce risque et
          t’engages à :
        </p>
        <ul>
          <li>
            être en état de pratiquer : un certificat médical de non contre-indication et une assurance couvrant la
            pratique sont vivement recommandés, et souvent exigés par le club ;
          </li>
          <li>respecter les consignes du club et de ses encadrants, ainsi que les règles de la discipline ;</li>
          <li>
            rouler avec contrôle : adapter son intensité au partenaire, ne jamais forcer une soumission, taper (tap)
            tôt et lâcher immédiatement quand l’autre tape ;
          </li>
          <li>
            respecter l’hygiène : kimono ou rashguard propre, ongles courts, pas de chaussures sur le tatami, ne pas
            rouler avec une infection de la peau (mycose, herpès, impétigo…) ;
          </li>
          <li>signaler toute blessure ou contre-indication au partenaire et à l’encadrant avant de rouler ;</li>
          <li>
            pour les mineurs : être accompagné ou avoir l’accord écrit d’un parent, selon les règles du club.
          </li>
        </ul>
        <p>
          {SITE.name} n’est pas présent pendant les séances et ne peut être tenu responsable d’un accident survenu
          pendant un open mat.
        </p>
      </>
    ),
  },
  {
    id: 'clubs',
    title: 'Espace club',
    body: (
      <>
        <p>
          Un club peut créer un espace pour publier ses open mats et voir qui vient. Chaque compte est vérifié avant
          d’être activé. Le club s’engage à :
        </p>
        <ul>
          <li>être réellement autorisé à représenter le club ;</li>
          <li>publier des informations exactes et à jour, et retirer une séance annulée ;</li>
          <li>avoir les droits sur les logos, photos et textes publiés ;</li>
          <li>
            n’utiliser les données des inscrits que pour organiser la séance (pas de prospection, pas de revente), les
            garder confidentielles et les supprimer quand elles ne servent plus ;
          </li>
          <li>garder ses identifiants secrets et nous prévenir en cas d’accès suspect.</li>
        </ul>
        <p>
          Pour les données des inscrits, le club agit comme responsable de traitement pour ses propres usages. Nous
          pouvons suspendre un compte ou retirer un contenu qui ne respecte pas ces règles.
        </p>
      </>
    ),
  },
  {
    id: 'interdits',
    title: 'Ce qui est interdit',
    body: (
      <ul>
        <li>Publier un contenu faux, trompeur, injurieux, discriminatoire ou illégal.</li>
        <li>Se faire passer pour un club ou une personne.</li>
        <li>Aspirer les données du site, le surcharger ou tenter de contourner ses protections.</li>
        <li>Utiliser les coordonnées des clubs ou des inscrits pour envoyer des messages non sollicités.</li>
      </ul>
    ),
  },
  {
    id: 'modifications',
    title: 'Modifications',
    body: (
      <p>
        Ces conditions peuvent évoluer avec le site. La date de mise à jour figure en haut de la page ; en cas de
        changement important, les clubs inscrits sont prévenus par e-mail. Une question ? <Mail />.
      </p>
    ),
  },
]

export function TermsPage() {
  useSeo(legalSeo('cgu'))
  return (
    <LegalLayout
      title="Conditions *d’utilisation*"
      intro="Les règles du jeu, sur le site et sur le tatami : ce que tu peux attendre de nous, et ce que nous attendons de toi."
      sections={CGU}
    />
  )
}

/* ─────────────────────────── Confidentialité et cookies ─────────────────────────── */

const PRIVACY: LegalSection[] = [
  {
    id: 'en-bref',
    title: 'En bref',
    body: (
      <ul>
        <li>Pas de publicité, pas de mesure d’audience, pas de cookie de pistage.</li>
        <li>Tu peux consulter tout l’annuaire sans donner la moindre information.</li>
        <li>Quand tu t’inscris à une séance, seul le club concerné voit tes informations.</li>
        <li>Tes données ne sont jamais vendues ni utilisées pour de la prospection.</li>
      </ul>
    ),
  },
  {
    id: 'responsable',
    title: 'Responsable du traitement',
    body: (
      <p>
        {LEGAL.editor}, éditeur de {SITE.name} (voir les <Link to="/mentions-legales">mentions légales</Link>).
        Pour toute question sur tes données : <Mail />.
      </p>
    ),
  },
  {
    id: 'donnees',
    title: 'Données collectées et pourquoi',
    body: (
      <>
        <dl>
          <div>
            <dt>Visite du site</dt>
            <dd>
              Aucune donnée personnelle. Notre hébergeur conserve des journaux techniques (adresse IP, page demandée) pour
              la sécurité et le bon fonctionnement du service.
            </dd>
          </div>
          <div>
            <dt>Inscription à une séance</dt>
            <dd>
              Prénom, nom (facultatif), e-mail, et selon le club : téléphone, ceinture, réponse à sa question. Pour
              transmettre ta venue au club et lui permettre de te contacter au sujet de la séance.
            </dd>
          </div>
          <div>
            <dt>Espace club</dt>
            <dd>
              Nom du club, nom du contact, e-mail, téléphone (facultatif), ville, site et Instagram. Pour vérifier le
              club, gérer son compte et publier ses open mats.
            </dd>
          </div>
        </dl>
        <p>
          Bases légales : ton <strong>consentement</strong>, donné en cochant la case lors de l’inscription, et
          l’exécution du service pour les comptes clubs. La protection du site contre les abus repose sur notre{' '}
          <strong>intérêt légitime</strong>.
        </p>
      </>
    ),
  },
  {
    id: 'destinataires',
    title: 'Qui y a accès',
    body: (
      <>
        <ul>
          <li>
            <strong>Le club organisateur</strong>, uniquement pour les inscriptions à ses propres séances.
          </li>
          <li>
            <strong>L’administrateur du site</strong>, pour la modération et le support.
          </li>
          <li>
            <strong>Nos sous-traitants techniques</strong> : Google (Firebase : base de données, authentification ;
            reCAPTCHA : protection anti-robots) et Vercel (hébergement).
          </li>
        </ul>
        <p>
          Ces prestataires peuvent traiter des données hors de l’Union européenne, notamment aux États-Unis. Ces
          transferts sont encadrés par le Data Privacy Framework UE–États-Unis et les clauses contractuelles types de la
          Commission européenne.
        </p>
        <p>Le public ne voit que des compteurs anonymes (« 12 viennent »), jamais les noms.</p>
      </>
    ),
  },
  {
    id: 'conservation',
    title: 'Durée de conservation',
    body: (
      <dl>
        <div>
          <dt>Inscriptions</dt>
          <dd>12 mois après la date de la séance, puis suppression.</dd>
        </div>
        <div>
          <dt>Comptes clubs</dt>
          <dd>Tant que le compte est actif ; supprimé dans les 3 mois suivant une demande de fermeture.</dd>
        </div>
        <div>
          <dt>Journaux techniques</dt>
          <dd>Selon la durée fixée par l’hébergeur, à des fins de sécurité.</dd>
        </div>
      </dl>
    ),
  },
  {
    id: 'droits',
    title: 'Tes droits',
    body: (
      <>
        <p>
          Tu peux à tout moment accéder à tes données, les rectifier, les effacer, en limiter l’usage, t’opposer à leur
          traitement, les récupérer (portabilité) et retirer ton consentement. Écris à <Mail /> : nous répondons sous un
          mois au plus.
        </p>
        <p>
          Pour annuler simplement une inscription, utilise le bouton prévu sur la fiche de l’open mat. Si tu estimes que
          tes droits ne sont pas respectés, tu peux saisir la{' '}
          <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noreferrer">
            CNIL
          </a>
          .
        </p>
        <p>Les moins de 15 ans doivent avoir l’accord d’un parent pour s’inscrire à une séance.</p>
      </>
    ),
  },
  {
    id: 'securite',
    title: 'Sécurité des données',
    body: (
      <>
        <p>Nous protégeons tes données avec des mesures techniques adaptées :</p>
        <ul>
          <li>connexion chiffrée (HTTPS) sur tout le site, avec des en-têtes de sécurité stricts ;</li>
          <li>
            règles d’accès côté serveur : un club ne peut lire que les inscriptions de ses propres open mats ;
          </li>
          <li>vérification que les requêtes viennent bien du site (App Check et reCAPTCHA) ;</li>
          <li>limitation du nombre d’envois pour bloquer les robots et les abus ;</li>
          <li>déconnexion automatique des espaces club et admin après une période d’inactivité.</li>
        </ul>
        <p>
          Aucun système n’est infaillible. En cas de violation de données présentant un risque, nous prévenons la CNIL
          dans les 72 heures et les personnes concernées dans les meilleurs délais.
        </p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies et stockage local',
    body: (
      <>
        <p>
          {SITE.name} n’utilise <strong>aucun cookie publicitaire ni de mesure d’audience</strong>. Seuls des éléments
          indispensables au fonctionnement et à la sécurité sont enregistrés dans ton navigateur ; ils sont dispensés de
          consentement (article 82 de la loi Informatique et Libertés), c’est pourquoi aucun bandeau ne s’affiche.
        </p>
        <dl>
          <div>
            <dt>Mes inscriptions</dt>
            <dd>Mémorise les séances où tu t’es inscrit, pour que tu puisses annuler. Stockage local, jusqu’à effacement.</dd>
          </div>
          <div>
            <dt>Anti-abus</dt>
            <dd>Compte tes derniers envois pour limiter le spam. Stockage local, une heure au plus.</dd>
          </div>
          <div>
            <dt>Session</dt>
            <dd>Garde les clubs et l’admin connectés. Durée de l’onglet ou de la session.</dd>
          </div>
          <div>
            <dt>reCAPTCHA</dt>
            <dd>
              Service de Google qui distingue humains et robots. Voir la{' '}
              <a href="https://policies.google.com/privacy?hl=fr" target="_blank" rel="noreferrer">
                politique de confidentialité de Google
              </a>
              .
            </dd>
          </div>
        </dl>
        <p>Tu peux tout effacer depuis les réglages de ton navigateur ; tu perdras alors la liste de tes inscriptions sur cet appareil.</p>
      </>
    ),
  },
]

export function PrivacyPage() {
  useSeo(legalSeo('confidentialite'))
  return (
    <LegalLayout
      title="Confidentialité *et cookies*"
      intro="Quelles données nous collectons, pourquoi, qui les voit, combien de temps nous les gardons et comment nous les protégeons."
      sections={PRIVACY}
    />
  )
}
