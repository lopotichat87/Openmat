import { motion } from 'motion/react'
import { PixelField } from '@/components/effects/PixelField'
import { ButtonLink } from '@/components/ui/Button'
import { Rule } from '@/components/ui/Frame'
import { Kicker } from '@/components/ui/Tag'

const STEPS = [
  {
    kicker: 'Tu cherches',
    text: 'Filtre par région, département, Gi ou No-Gi, jour de la semaine. Le bon tatami en trois clics.',
  },
  {
    kicker: 'Tu vérifies',
    text: 'Horaires, récurrence, mat fee, niveau attendu : chaque fiche dit tout ce qu’il faut savoir avant de venir.',
  },
  {
    kicker: 'Tu roules',
    text: 'Pousse la porte, salue le tatami, enchaîne les rounds. Nouveaux partenaires, nouveaux problèmes à résoudre.',
  },
]

export function HowItWorks() {
  return (
    <section id="comment" className="relative flex w-full flex-col md:px-[50px] md:pb-[50px]">
      <div className="mx-auto w-full max-w-[1400px] rounded-panel bg-carbon px-5 py-[100px] md:px-[50px]">
        <div className="flex flex-col items-center gap-10 text-center">
          <p className="caption-mono text-chalk/70">Comment ça marche</p>
          <motion.h2
            initial={{ opacity: 0, filter: 'blur(14px)' }}
            whileInView={{ opacity: 1, filter: 'blur(0px)' }}
            viewport={{ once: true, margin: '-15%' }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            className="text-[52px] leading-none tracking-[-0.04em] md:text-display"
          >
            Pas <span className="text-tatami">d’invitation</span>
          </motion.h2>
          <p className="max-w-[560px] text-[18px] leading-[1.6] text-fog md:text-[20px]">
            Un open mat n’appartient à personne et accueille tout le monde. Pas besoin d’être licencié dans le club :
            il suffit de venir avec l’envie de rouler et le respect du tapis.
          </p>
        </div>

        <Rule className="my-[80px] md:my-[100px]" />

        <div className="grid grid-cols-1 gap-16 md:grid-cols-2 md:gap-24">
          <div className="md:sticky md:top-32 md:self-start">
            <div className="relative aspect-square w-full max-w-[460px] overflow-hidden rounded-card bg-void">
              <PixelField className="absolute inset-0 h-full w-full" cell={8} threshold={0.64} speed={0.7} />
            </div>
          </div>

          <div className="flex flex-col gap-24 md:gap-[160px] md:py-10">
            {STEPS.map((s, i) => (
              <motion.div
                key={s.kicker}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-20%' }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="flex items-center justify-between border-b hairline pb-4">
                  <Kicker>{s.kicker}</Kicker>
                  <span className="caption-mono text-chalk/40">0{i + 1}</span>
                </div>
                <p className="mt-6 text-[26px] leading-[1.2] tracking-[-0.01em] md:text-[32px]">{s.text}</p>
              </motion.div>
            ))}
            <div>
              <ButtonLink to="/open-mats" variant="chip">
                Explorer l’annuaire
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
