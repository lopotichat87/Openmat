import clsx from 'clsx'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useMemo, useState, type KeyboardEvent } from 'react'
import { getDepartment, getRegion } from '@/data/geo/france'
import { Highlight, searchDepartments } from '@/features/open-mats/components/DepartmentSearch'
import type { Department } from '@/lib/types'

const label = (d: Department) => `${d.code} — ${d.name}`

/**
 * Champ département à saisie libre, avec prédictions (numéro ou nom, sans
 * se soucier des accents). La valeur est le code du département choisi.
 */
export function DepartmentCombobox({
  value,
  onChange,
  invalid,
  required,
}: {
  value: string
  onChange: (code: string) => void
  invalid?: boolean
  required?: boolean
}) {
  const selected = value ? getDepartment(value) : undefined
  const [query, setQuery] = useState(selected ? label(selected) : '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const listId = useId()

  // valeur changée de l'extérieur (ex. reprise du compte)
  useEffect(() => {
    if (selected) setQuery(label(selected))
  }, [selected])

  const results = useMemo(() => (selected && query === label(selected) ? [] : searchDepartments(query)), [query, selected])
  const show = open && results.length > 0

  const pick = (d: Department) => {
    onChange(d.code)
    setQuery(label(d))
    setOpen(false)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((a) => Math.min(a + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter' && show) {
      e.preventDefault()
      pick(results[active] ?? results[0])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const onBlur = () => {
    setOpen(false)
    if (selected && query === label(selected)) return
    // une seule prédiction (ou numéro exact) : on la retient
    const exact = results.find((d) => d.code.toLowerCase() === query.trim().toLowerCase())
    const only = exact ?? (results.length === 1 ? results[0] : undefined)
    if (only) pick(only)
    else if (!query.trim()) onChange('')
  }

  return (
    <label className="flex flex-col gap-3">
      <span className="caption-mono text-chalk/50">
        Département {required && <span className="text-belt">*</span>}
      </span>
      <span className="relative block">
        <input
          role="combobox"
          aria-expanded={show}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={show ? `${listId}-${active}` : undefined}
          autoComplete="off"
          placeholder="69 ou Rhône"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
            setOpen(true)
            if (value) onChange('')
          }}
          onFocus={() => setOpen(true)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          className={clsx(
            'peer w-full border-b bg-transparent pb-3 text-[18px] text-chalk outline-none placeholder:text-chalk/20',
            invalid ? 'border-belt' : 'hairline',
          )}
        />
        <span
          aria-hidden
          className="absolute bottom-0 left-0 h-px w-full origin-left scale-x-0 bg-tatami transition-transform duration-500 ease-out-expo peer-focus:scale-x-100"
        />
        {selected && <span aria-hidden className="absolute right-0 bottom-3 size-[6px] bg-tatami" />}

        <AnimatePresence>
          {show && (
            <motion.ul
              id={listId}
              role="listbox"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-card border hairline bg-graphite shadow-[0_20px_50px_rgba(0,0,0,0.6)]"
            >
              {results.map((d, i) => (
                <li
                  key={d.code}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  // mousedown : avant le blur du champ
                  onMouseDown={(e) => {
                    e.preventDefault()
                    pick(d)
                  }}
                  onMouseEnter={() => setActive(i)}
                  className={clsx(
                    'flex cursor-pointer flex-col gap-1 px-4 py-3 text-[16px] transition-colors',
                    i === active ? 'bg-slate' : '',
                  )}
                >
                  <span className="truncate">
                    <span className="mr-3 font-mono text-[13px] text-chalk/50">{d.code}</span>
                    <Highlight text={d.name} query={query} />
                  </span>
                  <span className="truncate pl-[38px] caption-mono text-chalk/35">{getRegion(d.regionCode)?.name}</span>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </span>
    </label>
  )
}
