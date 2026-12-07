import { motion, useMotionTemplate, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { ParticleField } from '@/components/effects/ParticleField'
import { RevealText } from '@/components/ui/RevealText'

/**
 * Hero plein écran : nuage de particules vert tatami, titre révélé mot à mot,
 * qui se floute et s'efface quand on scrolle (comme le site de référence).
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const blur = useTransform(scrollYProgress, [0, 0.55], [0, 18])
  const opacity = useTransform(scrollYProgress, [0, 0.55], [1, 0])
  const y = useTransform(scrollYProgress, [0, 1], [0, -120])
  const filter = useMotionTemplate`blur(${blur}px)`
  const canvasOpacity = useTransform(scrollYProgress, [0.2, 0.9], [1, 0])

  const scrollNext = () => document.getElementById('manifeste')?.scrollIntoView({ behavior: 'smooth' })

  return (
    <section ref={ref} className="relative flex h-svh w-full items-center justify-center overflow-clip bg-void">
      <motion.div style={{ opacity: canvasOpacity }} className="absolute inset-0">
        <ParticleField className="h-full w-full" />
      </motion.div>

      <motion.div style={{ filter, opacity, y }} className="container-page relative z-10 flex flex-col items-center">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 1 }}
          className="mb-8 caption-mono text-chalk/70"
        >
          Jiu-jitsu · Grappling · Gi · No-Gi — France
        </motion.p>
        <RevealText
          as="h1"
          onMount
          delay={0.35}
          stagger={0.09}
          text={'Chaque tatami de France\nest un *open mat*'}
          className="text-center text-[44px] leading-[1.02] tracking-[-0.03em] sm:text-[64px] md:text-display"
        />
      </motion.div>

      <motion.button
        type="button"
        onClick={scrollNext}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.6, duration: 0.6 }}
        aria-label="Faire défiler vers la suite"
        className="absolute bottom-[50px] left-1/2 z-10 grid size-7 -translate-x-1/2 place-items-center rounded-[6px] border border-belt/70 bg-graphite/70 text-belt backdrop-blur"
      >
        <motion.span
          animate={{ y: [0, 3, 0] }}
          transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
          className="font-mono text-[11px] leading-none"
        >
          ↓
        </motion.span>
      </motion.button>
    </section>
  )
}
