import { Link } from 'react-router'
import { Reveal } from '@/components/ui/Reveal'
import { Kicker } from '@/components/ui/Tag'
import { citiesOf } from '@/data/geo/cities'
import { getDepartmentsOfRegion } from '@/data/geo/france'
import { inPlace, placeCities, placeFaq, regionPath } from '@/lib/seo-content'
import type { Department, Region } from '@/lib/types'

/**
 * Bas de page région / département : texte lisible par Google (villes, termes
 * recherchés), liens vers chaque département et questions fréquentes.
 * Les mêmes questions sont envoyées à Google en données structurées (FAQPage).
 */
export function PlaceGuide({ region, department }: { region: Region; department?: Department }) {
  const cities = placeCities(region, department)
  const faq = placeFaq(region, department)
  const where = inPlace(region, department)

  return (
    <section aria-labelledby="guide-titre" className="grid grid-cols-1 gap-12 border-t hairline pt-16 lg:grid-cols-[1fr_1.3fr]">
      <Reveal className="flex flex-col gap-6">
        <Kicker>Le guide</Kicker>
        <h2 id="guide-titre" className="text-[32px] leading-[1.05] tracking-[-0.02em] md:text-[40px]">
          Où rouler {where} ?
        </h2>
        <p className="max-w-[560px] text-[17px] leading-[1.6] text-fog">
          Retrouve ici chaque open mat de jiu-jitsu brésilien (JJB), de grappling, de luta livre et de No-Gi {where}
          {cities.length > 0 && <> : {cities.join(', ')}</>}. Horaires, mat fee, tenue Gi ou No-Gi : tout est sur la fiche
          de chaque club, mise à jour par le club lui-même.
        </p>

        {!department && (
          <ul className="mt-2 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
            {getDepartmentsOfRegion(region.code).map((d) => (
              <li key={d.code}>
                <Link to={regionPath(region, d)} className="group block">
                  <span className="label-mono text-chalk/80 transition-colors group-hover:text-tatami">
                    Open mat {d.name} ({d.code})
                  </span>
                  <span className="mt-1 block text-[14px] text-chalk/45">{citiesOf(d.code).join(', ')}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Reveal>

      <Reveal delay={0.1} className="flex flex-col">
        <Kicker>Questions fréquentes</Kicker>
        <div className="mt-6 border-t hairline">
          {faq.map(({ q, a }) => (
            <details key={q} className="group border-b hairline">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] leading-snug transition-colors hover:text-tatami [&::-webkit-details-marker]:hidden">
                {q}
                <span aria-hidden className="text-belt transition-transform duration-300 group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="pb-6 text-[16px] leading-[1.6] text-fog">{a}</p>
            </details>
          ))}
        </div>
      </Reveal>
    </section>
  )
}
