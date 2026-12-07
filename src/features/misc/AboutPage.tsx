import { PageHeader } from '@/components/layout/PageHeader'
import { ButtonLink } from '@/components/ui/Button'
import { Kicker } from '@/components/ui/Tag'
import { useSeo } from '@/lib/seo'

const BLOCKS = [
  {
    k: 'Pourquoi',
    t: 'Les open mats sont éparpillés entre stories Instagram, groupes WhatsApp et bouche-à-oreille. Openmat les rassemble au même endroit.',
  },
  {
    k: 'Pour qui',
    t: 'Pratiquants de jiu-jitsu brésilien, de grappling, de luta livre — débutants comme compétiteurs, en déplacement ou chez eux.',
  },
  {
    k: 'Comment',
    t: 'Chaque open mat est vérifié avant publication. Bientôt, les clubs pourront gérer eux-mêmes leurs créneaux.',
  },
]

export function AboutPage() {
  useSeo({
    title: 'Le projet',
    description: 'Openmat recense les open mats de jiu-jitsu brésilien et de grappling en France, fait par et pour les grapplers. Les clubs publient leurs créneaux gratuitement.',
    path: '/a-propos',
  })
  return (
    <>
      <PageHeader crumbs={[{ to: '/', label: 'Accueil' }, { label: 'Le projet' }]} title="Fait *par* des grapplers" />
      <div className="container-page grid grid-cols-1 gap-16 py-20 pb-[140px] md:grid-cols-3">
        {BLOCKS.map((b) => (
          <div key={b.k}>
            <div className="border-b hairline pb-4">
              <Kicker>{b.k}</Kicker>
            </div>
            <p className="mt-6 text-heading-sm">{b.t}</p>
          </div>
        ))}
        <div className="md:col-span-3">
          <ButtonLink to="/open-mats">Explorer l’annuaire</ButtonLink>
        </div>
      </div>
    </>
  )
}
