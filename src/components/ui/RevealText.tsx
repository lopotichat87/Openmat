import clsx from 'clsx'
import { motion, type Variants } from 'motion/react'
import { Fragment, type ElementType } from 'react'

const motionCache = new Map<ElementType, ElementType>()
const getMotion = (tag: ElementType) => {
  if (!motionCache.has(tag)) motionCache.set(tag, motion.create(tag as 'h2') as ElementType)
  return motionCache.get(tag)!
}

/** Découpe en mots ; un segment *entre astérisques* (un ou plusieurs mots) passe en accent. */
function tokenize(line: string) {
  let inAccent = false
  return line.split(' ').map((raw) => {
    let text = raw
    const opens = text.startsWith('*')
    if (opens) text = text.slice(1)
    const closes = text.includes('*')
    text = text.replace('*', '')
    const accent = inAccent || opens
    if (opens && !closes) inAccent = true
    if (closes) inAccent = false
    return { text, accent }
  })
}

const container: Variants = {
  hidden: {},
  show: ({ stagger, delay }: { stagger: number; delay: number }) => ({
    transition: { staggerChildren: stagger, delayChildren: delay },
  }),
}

const word: Variants = {
  hidden: { opacity: 0, filter: 'blur(12px)', y: '0.25em' },
  show: { opacity: 1, filter: 'blur(0px)', y: 0, transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] } },
}

interface Props {
  /** Texte ; entourer un mot de *astérisques* pour le passer en couleur d'accent. */
  text: string
  as?: ElementType
  className?: string
  stagger?: number
  /** Animation au montage (hero) plutôt qu'à l'entrée dans le viewport. */
  onMount?: boolean
  delay?: number
}

/**
 * Révélation mot à mot : chaque mot passe de flou + décalé à net,
 * en cascade — reproduit l'apparition des titres du site de référence.
 */
export function RevealText({ text, as: Tag = 'h2', className, stagger = 0.08, onMount = false, delay = 0 }: Props) {
  const MotionTag = getMotion(Tag)
  const lines = text.split('\n')
  const trigger = onMount
    ? { animate: 'show' }
    : { whileInView: 'show', viewport: { once: true, margin: '-15%' } }

  return (
    <MotionTag
      className={className}
      variants={container}
      custom={{ stagger, delay }}
      initial="hidden"
      {...trigger}
    >
      {lines.map((line, li) => (
        <Fragment key={li}>
          {li > 0 && <br />}
          {tokenize(line).map((t, wi) => (
            <Fragment key={wi}>
              {wi > 0 && ' '}
              <motion.span variants={word} className={clsx('inline-block', t.accent && 'text-tatami')}>
                {t.text}
              </motion.span>
            </Fragment>
          ))}
        </Fragment>
      ))}
    </MotionTag>
  )
}
