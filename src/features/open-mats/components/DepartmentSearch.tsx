import clsx from 'clsx'
import { AnimatePresence, motion } from 'motion/react'
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { DEPARTMENTS, getRegion } from '@/data/geo/france'
import { useAsync } from '@/hooks/use-async'
import { openMatsRepository } from '@/lib/open-mats-repository'
import type { Department } from '@/lib/types'

/** Minuscules, sans accents ni tirets : « Côte-d'Or » -> « cote d or ». */
const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[-'’]/g, ' ')

const INDEX = DEPARTMENTS.map((d) => ({ d, name: norm(d.name), code: d.code.toLowerCase() }))

/** Numéro exact > numéro qui commence par > nom qui commence par > mot qui commence par > contient. */
export function searchDepartments(query: string): Department[] {
  const q = norm(query.trim())
  if (!q) return []
  const scored: { d: Department; s: number }[] = []
  for (const { d, name, code } of INDEX) {
    let s = 0
    if (code === q) s = 100
    else if (code.startsWith(q)) s = 80
    else if (name.startsWith(q)) s = 60
    else if (name.split(' ').some((w) => w.startsWith(q))) s = 40
    else if (name.includes(q)) s = 20
    if (s) scored.push({ d, s })
  }
  return scored
    .sort((a, b) => b.s - a.s || a.d.code.localeCompare(b.d.code, 'fr', { numeric: true }))
    .slice(0, 6)
    .map((x) => x.d)
}

/** Met en évidence la partie du nom qui correspond à la saisie. */
export function Highlight({ text, query }: { text: string; query: string }) {
  const q = norm(query.trim())
  const i = q ? norm(text).indexOf(q) : -1
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <span className="text-tatami">{text.slice(i, i + q.length)}</span>
      {text.slice(i + q.length)}
    </>
  )
}

export function DepartmentSearch({ className }: { className?: string }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const { data: counts } = useAsync(() => openMatsRepository.countByDepartment(), [])

  const results = useMemo(() => searchDepartments(query), [query])
  const show = open && query.trim().length > 0

  const go = (d: Department) => {
    const region = getRegion(d.regionCode)
    if (!region) return
    setOpen(false)
    navigate(`/regions/${region.slug}/${d.slug}`)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((a) => Math.min(a + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault()
      go(results[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className={clsx('relative', className)}>
      <label
        className="group flex items-center gap-4 rounded-card border hairline bg-carbon px-5 transition-colors focus-within:border-tatami/60"
        onClick={() => inputRef.current?.focus()}
      >
        <svg aria-hidden viewBox="0 0 20 20" className="size-5 shrink-0 text-chalk/40 transition-colors group-focus-within:text-tatami">
          <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="m13 13 4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
        </svg>
        <span className="sr-only">Rechercher un département</span>
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={show}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={show && results[active] ? `${listId}-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          value={query}
          placeholder="Ton département : Gironde, 69, Bouches-du-Rhône…"
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="h-16 min-w-0 flex-1 bg-transparent text-[18px] text-chalk outline-none placeholder:text-chalk/35"
        />
        {query && (
          <button
            type="button"
            aria-label="Effacer"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setQuery('')
              inputRef.current?.focus()
            }}
            className="caption-mono text-chalk/40 transition-colors hover:text-chalk"
          >
            Effacer
          </button>
        )}
      </label>

      <AnimatePresence>
        {show && (
          <motion.ul
            id={listId}
            role="listbox"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-x-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-card border hairline bg-graphite/95 p-2 shadow-[0_24px_60px_rgba(0,0,0,0.6)] backdrop-blur-md"
          >
            {results.length ? (
              results.map((d, i) => {
                const n = counts?.[d.code] ?? 0
                return (
                  <li
                    key={d.code}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => go(d)}
                    className={clsx(
                      'flex cursor-pointer items-center gap-4 rounded-[10px] px-3 py-3 transition-colors',
                      i === active && 'bg-slate',
                    )}
                  >
                    <span className="w-9 shrink-0 font-mono text-[13px] text-chalk/50">{d.code}</span>
                    <span className="min-w-0 flex-1 truncate text-[17px]">
                      <Highlight text={d.name} query={query} />
                      <span className="ml-3 caption-mono text-chalk/35">{getRegion(d.regionCode)?.name}</span>
                    </span>
                    <span className={clsx('shrink-0 caption-mono', n ? 'text-tatami' : 'text-chalk/30')}>
                      {n ? `${String(n).padStart(2, '0')} open mat${n > 1 ? 's' : ''}` : 'Aucun'}
                    </span>
                    <span aria-hidden className={clsx('text-belt transition-opacity', i === active ? 'opacity-100' : 'opacity-0')}>
                      →
                    </span>
                  </li>
                )
              })
            ) : (
              <li className="px-3 py-4 caption-mono text-chalk/45">Aucun département ne correspond à « {query.trim()} »</li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
