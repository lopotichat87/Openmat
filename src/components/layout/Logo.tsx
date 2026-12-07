import { AnimatePresence, motion } from 'motion/react'

/** Logo : wordmark « où rouler » qui se replie en monogramme empilé une fois la page scrollée. */
export function Logo({ compact }: { compact: boolean }) {
  return (
    <span className="relative flex h-8 items-center font-display text-chalk select-none">
      <AnimatePresence mode="wait" initial={false}>
        {compact ? (
          <motion.span
            key="compact"
            initial={{ opacity: 0, filter: 'blur(6px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, filter: 'blur(6px)' }}
            transition={{ duration: 0.35 }}
            className="grid grid-cols-[auto_auto] items-center gap-x-1.5 font-mono text-[11px] leading-[0.95] tracking-[0.08em] uppercase"
          >
            <span className="row-span-2 grid grid-cols-2 gap-[2px]">
              <span className="size-[6px] bg-tatami" />
              <span className="size-[6px] bg-chalk" />
              <span className="size-[6px] bg-chalk" />
              <span className="size-[6px] bg-chalk/35" />
            </span>
            <span>où</span>
            <span>rouler</span>
          </motion.span>
        ) : (
          <motion.span
            key="full"
            initial={{ opacity: 0, filter: 'blur(6px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, filter: 'blur(6px)' }}
            transition={{ duration: 0.35 }}
            className="flex items-center gap-2 text-[22px] leading-none tracking-[-0.04em]"
          >
            <span aria-hidden className="grid grid-cols-2 gap-[2px]">
              <span className="size-[7px] bg-tatami" />
              <span className="size-[7px] bg-chalk" />
              <span className="size-[7px] bg-chalk" />
              <span className="size-[7px] bg-chalk/35" />
            </span>
            où rouler
          </motion.span>
        )}
      </AnimatePresence>
      <span className="sr-only">Où Rouler — accueil</span>
    </span>
  )
}
