import clsx from 'clsx'
import { motion } from 'motion/react'
import { useEffect, useRef } from 'react'

interface Props {
  /** 4 petits labels mono au-dessus. */
  labels: [string, string, string, string]
  /** Grands mots ; préfixer d'un * pour l'accent. */
  words: string[]
  className?: string
}

/** Écart minimal entre les mots quand ils sont "collés" (en px). */
const MIN_GAP = 10

/**
 * "Échafaudage éditorial" : 4 labels mono répartis sur la largeur, puis de très
 * grands mots. Les mots arrivent collés au centre ; à mesure que la section
 * monte dans l'écran, l'espace entre eux grandit (lié au scroll, lissé) jusqu'à
 * ce que « Tous » touche le bord gauche et « rounds » le bord droit.
 */
export function WordRow({ labels, words, className }: Props) {
  const rowRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    let maxGap = MIN_GAP
    let current = 0
    let raf = 0

    // écart maximal = largeur disponible − largeur cumulée des mots, réparti entre eux
    const measure = () => {
      const spans = Array.from(row.children) as HTMLElement[]
      const wordsWidth = spans.reduce((sum, el) => sum + el.offsetWidth, 0)
      maxGap = Math.max(MIN_GAP, (row.clientWidth - wordsWidth) / Math.max(1, spans.length - 1))
    }

    // progression : 0 quand la ligne entre en bas (90 % de l'écran), 1 quand elle atteint 50 %
    const tick = () => {
      const vh = window.innerHeight
      const top = row.getBoundingClientRect().top
      const target = Math.min(1, Math.max(0, (vh * 0.9 - top) / (vh * 0.4)))
      current += (target - current) * 0.1 // lissage => mouvement fluide
      const eased = 1 - Math.pow(1 - current, 3)
      row.style.columnGap = `${MIN_GAP + eased * (maxGap - MIN_GAP)}px`
      raf = requestAnimationFrame(tick)
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(row)
    document.fonts?.ready.then(measure)
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [words.join(' ')])

  return (
    <div className={clsx('container-page', className)}>
      <div className="grid grid-cols-4 caption-mono text-chalk/80">
        {labels.map((l, i) => (
          <motion.span
            key={l + i}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08, duration: 0.6 }}
            className={clsx(i === 3 && 'text-right')}
          >
            {l}
          </motion.span>
        ))}
      </div>
      <div
        ref={rowRef}
        style={{ columnGap: MIN_GAP }}
        className="mt-6 flex flex-nowrap items-baseline justify-center text-[40px] leading-none tracking-[-0.04em] whitespace-nowrap sm:text-[72px] lg:text-[112px]"
      >
        {words.map((w, i) => {
          const accent = w.startsWith('*')
          return (
            <motion.span
              key={w + i}
              initial={{ opacity: 0, filter: 'blur(16px)' }}
              whileInView={{ opacity: 1, filter: 'blur(0px)' }}
              viewport={{ once: true, margin: '-5%' }}
              transition={{ delay: i * 0.1, duration: 1, ease: [0.16, 1, 0.3, 1] }}
              className={clsx(accent && 'text-tatami')}
            >
              {accent ? w.slice(1) : w}
            </motion.span>
          )
        })}
      </div>
    </div>
  )
}
