import clsx from 'clsx'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export interface SelectOption {
  value: string
  label: string
}

interface Props {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  id?: string
  'aria-label'?: string
  className?: string
  /** Fond du bouton : `carbon` (pages publiques) ou `void` (espaces club / admin). */
  tone?: 'carbon' | 'void'
  invalid?: boolean
}

const GAP = 6
const MAX_H = 320

/**
 * Liste déroulante maison : le menu sort du bouton (même largeur, ancré dessus),
 * matière translucide floutée, ressort sans rebond, coche sur l'option choisie.
 * Clavier complet : flèches, Début/Fin, Entrée, Échap, saisie de la première lettre.
 */
export function Select({ value, onChange, options, id, className, tone = 'carbon', invalid, ...aria }: Props) {
  const autoId = useId()
  const listId = `${id ?? autoId}-list`
  const reduce = useReducedMotion()
  const btn = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxH: number; up: boolean }>()
  const typed = useRef({ text: '', at: 0 })

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  const current = options.find((o) => o.value === value) ?? options[0]

  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect()
    if (!r) return
    const below = window.innerHeight - r.bottom - GAP - 12
    const above = r.top - GAP - 12
    const need = Math.min(MAX_H, options.length * 40 + 10)
    const up = below < need && above > below
    const width = Math.max(r.width, 220)
    const left = Math.min(r.left, window.innerWidth - width - 12)
    setPos(
      up
        ? { left, width, bottom: window.innerHeight - r.top + GAP, maxH: Math.min(MAX_H, above), up }
        : { left, width, top: r.bottom + GAP, maxH: Math.min(MAX_H, below), up },
    )
  }, [options.length])

  const show = (index = selectedIndex) => {
    place()
    setActive(index)
    setOpen(true)
  }
  const close = (refocus = true) => {
    setOpen(false)
    // après coup : sinon le « Entrée » qui vient de choisir rouvre le menu sur le bouton
    if (refocus) setTimeout(() => btn.current?.focus())
  }
  const pick = (i: number) => {
    const o = options[i]
    if (o && o.value !== value) onChange(o.value)
    close()
  }

  // garder le menu collé au bouton pendant le défilement
  useLayoutEffect(() => {
    if (!open) return
    list.current?.focus({ preventScroll: true })
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, place])

  // clic en dehors : fermer
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (!list.current?.contains(t) && !btn.current?.contains(t)) close(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  // l'option active reste visible
  useEffect(() => {
    if (open) list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const typeahead = (key: string) => {
    const now = Date.now()
    typed.current = { text: (now - typed.current.at > 600 ? '' : typed.current.text) + key.toLowerCase(), at: now }
    const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    const q = norm(typed.current.text)
    const start = typed.current.text.length === 1 ? active + 1 : active
    for (let k = 0; k < options.length; k++) {
      const i = (start + k) % options.length
      if (norm(options[i].label).startsWith(q)) return i
    }
    return -1
  }

  const onListKey = (e: React.KeyboardEvent) => {
    const last = options.length - 1
    const move = (i: number) => {
      e.preventDefault()
      setActive(Math.min(last, Math.max(0, i)))
    }
    switch (e.key) {
      case 'ArrowDown':
        return move(active + 1)
      case 'ArrowUp':
        return move(active - 1)
      case 'Home':
      case 'PageUp':
        return move(0)
      case 'End':
      case 'PageDown':
        return move(last)
      case 'Enter':
      case ' ':
        e.preventDefault()
        return pick(active)
      case 'Escape':
        e.preventDefault()
        return close()
      case 'Tab':
        return close(false)
      default:
        if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
          const i = typeahead(e.key)
          if (i >= 0) move(i)
        }
    }
  }

  const onButtonKey = (e: React.KeyboardEvent) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault()
      show(e.key === 'ArrowUp' ? Math.max(0, selectedIndex - 1) : selectedIndex)
    } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
      // comme un <select> natif : une lettre change la valeur sans ouvrir
      const i = typeahead(e.key)
      if (i >= 0 && options[i].value !== value) onChange(options[i].value)
    }
  }

  const spring = reduce ? { duration: 0.15 } : { type: 'spring' as const, bounce: 0, duration: 0.28 }

  return (
    <>
      <button
        ref={btn}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-invalid={invalid || undefined}
        {...aria}
        onClick={() => (open ? close() : show())}
        onKeyDown={onButtonKey}
        className={clsx(
          'group flex h-11 w-full min-w-0 items-center justify-between gap-3 rounded-tag border px-3 text-left text-[15px] text-chalk outline-none',
          'transition-[border-color,background-color,transform] duration-150 active:scale-[0.99]',
          'focus-visible:border-tatami hover:border-chalk/40',
          tone === 'carbon' ? 'bg-carbon' : 'bg-void',
          invalid ? 'border-belt' : open ? 'border-tatami/70' : 'hairline',
          className,
        )}
      >
        <span className="truncate">{current?.label}</span>
        <svg
          aria-hidden
          width="10"
          height="6"
          viewBox="0 0 10 6"
          className={clsx('shrink-0 text-chalk/60 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]', open && 'rotate-180 text-tatami')}
        >
          <path d="M1 1l4 4 4-4" stroke="currentColor" fill="none" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {createPortal(
        <AnimatePresence>
          {open && pos && (
            <motion.ul
              ref={list}
              id={listId}
              role="listbox"
              tabIndex={-1}
              aria-label={aria['aria-label']}
              aria-labelledby={aria['aria-label'] ? undefined : id}
              aria-activedescendant={`${listId}-${active}`}
              onKeyDown={onListKey}
              initial={{ opacity: 0, scale: reduce ? 1 : 0.96, y: reduce ? 0 : pos.up ? 4 : -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: reduce ? 1 : 0.98, transition: { duration: 0.12 } }}
              transition={spring}
              style={{
                position: 'fixed',
                left: pos.left,
                width: pos.width,
                top: pos.top,
                bottom: pos.bottom,
                maxHeight: pos.maxH,
                transformOrigin: pos.up ? 'bottom center' : 'top center',
              }}
              className={clsx(
                'z-[100] overflow-y-auto overscroll-contain rounded-[12px] border border-chalk/12 p-1 outline-none',
                'bg-graphite/92 shadow-[0_18px_50px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(238,233,223,0.06)] backdrop-blur-xl backdrop-saturate-150',
                '[scrollbar-width:thin] [scrollbar-color:var(--color-iron)_transparent]',
                'motion-safe:will-change-transform',
              )}
            >
              {options.map((o, i) => {
                const selected = o.value === value
                return (
                  <li
                    key={o.value}
                    id={`${listId}-${i}`}
                    data-i={i}
                    role="option"
                    aria-selected={selected}
                    onPointerMove={() => active !== i && setActive(i)}
                    onClick={() => pick(i)}
                    className={clsx(
                      'flex min-h-10 cursor-pointer select-none items-center gap-2.5 rounded-[8px] py-2 pl-2.5 pr-3 text-[15px] leading-snug transition-colors duration-100',
                      i === active ? 'bg-chalk/[0.09] text-chalk' : 'text-chalk/80',
                    )}
                  >
                    <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" className={clsx('shrink-0 text-tatami', !selected && 'invisible')}>
                      <path d="M2.5 7.5l3 3 6-7" stroke="currentColor" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className={clsx('min-w-0', selected && 'text-chalk')}>{o.label}</span>
                  </li>
                )
              })}
            </motion.ul>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}
