import { motion } from 'motion/react'
import { Link } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { RevealText } from '@/components/ui/RevealText'
import { Sparkle } from '@/components/ui/Sparkle'
import { OpenMatPoster } from '@/features/open-mats/components/OpenMatPoster'
import { useAsync } from '@/hooks/use-async'
import { openMatsRepository } from '@/lib/open-mats-repository'

const EASE = [0.16, 1, 0.3, 1] as const

/** Les trois billets en éventail : position finale de chacun. */
const FAN = [
  { rotate: -9, x: '-34%', y: 18 },
  { rotate: 7, x: '30%', y: 26 },
  { rotate: -1.5, x: '0%', y: 0 },
]

/**
 * Section courte qui explique l'annuaire et envoie vers la page des open mats :
 * un texte, trois chiffres, un bouton, et quelques billets en éventail.
 */
export function Featured() {
  const { data } = useAsync(() => openMatsRepository.list(), [])
  const items = data ?? []
  const stats = [
    { value: items.length, label: 'open mats' },
    { value: new Set(items.map((o) => o.departmentCode)).size, label: 'départements' },
    { value: new Set(items.flatMap((o) => o.schedules.map((s) => s.day))).size, label: 'jours sur 7' },
  ]
  const fan = items.slice(0, 3)

  return (
    <section className="flex w-full flex-col gap-[50px] overflow-clip py-[100px] md:gap-[80px]">
      <div className="container-page flex items-start gap-6 md:gap-10 md:pl-[100px]">
        <Sparkle className="mt-2 size-12 shrink-0 md:size-24" />
        <RevealText
          text={'Trouve les *sessions* qui\nfont *vibrer* ta semaine\nde *grappler* :'}
          className="text-[36px] leading-[1.06] tracking-[-0.02em] md:text-heading"
        />
      </div>

      <div className="container-page grid items-center gap-16 lg:grid-cols-2 lg:gap-10">
        {/* texte + chiffres + bouton */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="flex flex-col gap-10 md:pl-[100px] lg:pl-[calc(100px+6rem)]"
        >
          <p className="max-w-[460px] text-[20px] leading-[1.45] text-chalk/80">
            Tous les open mats de France sur une seule page. Filtre par <span className="text-chalk">région</span>,{' '}
            <span className="text-chalk">département</span>, <span className="text-chalk">jour</span> ou{' '}
            <span className="text-chalk">Gi / No-Gi</span>, et trouve où rouler ce week-end.
          </p>

          <dl className="grid max-w-[460px] grid-cols-3 border-y hairline">
            {stats.map((s, i) => (
              <div key={s.label} className={i ? 'border-l hairline py-5 pl-5' : 'py-5'}>
                <dt className="sr-only">{s.label}</dt>
                <dd>
                  <span className="block text-[40px] leading-none tracking-[-0.04em] text-tatami">
                    {data ? String(s.value).padStart(2, '0') : '··'}
                  </span>
                  <span className="mt-2 block caption-mono text-chalk/50">{s.label}</span>
                </dd>
              </div>
            ))}
          </dl>

          <ButtonLink to="/open-mats" className="self-start">
            Voir tous les open mats
          </ButtonLink>
        </motion.div>

        {/* billets en éventail */}
        <Link
          to="/open-mats"
          aria-label="Voir tous les open mats"
          className="group relative mx-auto block aspect-[4/3] w-[min(78vw,420px)]"
        >
          {fan.map((om, i) => (
            <motion.div
              key={om.id}
              aria-hidden
              initial={{ opacity: 0, rotate: 0, x: '0%', y: 40 }}
              whileInView={{ opacity: 1, ...FAN[i] }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: 1, delay: 0.15 + i * 0.12, ease: EASE }}
              className="absolute inset-0 overflow-hidden rounded-card shadow-[0_30px_70px_rgba(0,0,0,0.7)]"
            >
              <OpenMatPoster om={om} />
            </motion.div>
          ))}
        </Link>
      </div>
    </section>
  )
}
