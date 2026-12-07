import clsx from 'clsx'
import type { ReactNode } from 'react'
import { Select } from '@/components/ui/Select'
import { DEPARTMENTS, REGIONS, getDepartmentsOfRegion, getRegion } from '@/data/geo/france'
import { DISCIPLINE_LABEL, WEEKDAYS } from '@/lib/labels'
import type { OpenMatFilters } from '@/lib/types'

interface Props {
  value: OpenMatFilters
  onChange: (patch: Partial<OpenMatFilters>) => void
  onReset: () => void
  /** Masquer les sélecteurs géographiques (pages région / département). */
  hideGeo?: boolean
}

function Field({ label, children, htmlFor }: { label: string; children: ReactNode; htmlFor: string }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="caption-mono text-chalk/50">
        {label}
      </label>
      {children}
    </div>
  )
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex h-11 rounded-tag border hairline bg-carbon p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={clsx(
            'flex-1 rounded-[6px] px-3 label-mono transition-colors duration-200',
            value === o.value ? 'bg-slate text-tatami' : 'text-chalk/70 hover:text-chalk',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Filters({ value, onChange, onReset, hideGeo }: Props) {
  const region = value.region ? getRegion(value.region) : undefined
  const departments = region ? getDepartmentsOfRegion(region.code) : DEPARTMENTS

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-12">
      <div className="sm:col-span-2 lg:col-span-4">
        <Field label="Recherche" htmlFor="f-q">
          <input
            id="f-q"
            type="search"
            placeholder="Ville, club, code postal…"
            value={value.q ?? ''}
            onChange={(e) => onChange({ q: e.target.value })}
            className="h-11 w-full rounded-tag border hairline bg-carbon px-3 text-[15px] text-chalk placeholder:text-chalk/35 outline-none transition-colors hover:border-chalk/40 focus:border-tatami"
          />
        </Field>
      </div>

      {!hideGeo && (
        <>
          <div className="lg:col-span-4">
            <Field label="Région" htmlFor="f-region">
              <Select
                id="f-region"
                value={region?.slug ?? ''}
                onChange={(v) => onChange({ region: v || undefined, department: undefined })}
                options={[{ value: '', label: 'Toutes les régions' }, ...REGIONS.map((r) => ({ value: r.slug, label: r.name }))]}
              />
            </Field>
          </div>
          <div className="lg:col-span-4">
            <Field label="Département" htmlFor="f-dept">
              <Select
                id="f-dept"
                value={value.department ?? ''}
                onChange={(v) => onChange({ department: v || undefined })}
                options={[
                  { value: '', label: 'Tous les départements' },
                  ...departments.map((d) => ({ value: d.code, label: `${d.code} — ${d.name}` })),
                ]}
              />
            </Field>
          </div>
        </>
      )}

      <div className="sm:col-span-2 lg:col-span-4">
        <Field label="Tenue" htmlFor="f-attire">
          <Segmented
            label="Tenue"
            value={value.attire ?? 'all'}
            onChange={(attire) => onChange({ attire })}
            options={[
              { value: 'all', label: 'Tous' },
              { value: 'gi', label: 'Gi' },
              { value: 'nogi', label: 'No-Gi' },
            ]}
          />
        </Field>
      </div>

      <div className="lg:col-span-3">
        <Field label="Discipline" htmlFor="f-disc">
          <Select
            id="f-disc"
            value={value.discipline ?? 'all'}
            onChange={(v) => onChange({ discipline: v as OpenMatFilters['discipline'] })}
            options={[{ value: 'all', label: 'Toutes' }, ...Object.entries(DISCIPLINE_LABEL).map(([k, v]) => ({ value: k, label: v }))]}
          />
        </Field>
      </div>

      <div className="lg:col-span-3">
        <Field label="Jour" htmlFor="f-day">
          <Select
            id="f-day"
            value={value.day ?? 'all'}
            onChange={(v) => onChange({ day: v as OpenMatFilters['day'] })}
            options={[
              { value: 'all', label: 'Tous les jours' },
              ...WEEKDAYS.map((d) => ({ value: d, label: d.charAt(0).toUpperCase() + d.slice(1) })),
            ]}
          />
        </Field>
      </div>

      <div className="flex items-end gap-3 sm:col-span-2 lg:col-span-2">
        <label className="flex h-11 flex-1 cursor-pointer items-center gap-3 rounded-tag border hairline bg-carbon px-3 label-mono text-chalk/80 has-[:checked]:border-tatami/60 has-[:checked]:text-tatami">
          <input
            type="checkbox"
            className="size-3.5 accent-[var(--color-tatami)]"
            checked={!!value.free}
            onChange={(e) => onChange({ free: e.target.checked || undefined })}
          />
          Gratuit
        </label>
        <button type="button" onClick={onReset} className="h-11 label-mono text-chalk/50 hover:text-belt">
          Reset
        </button>
      </div>
    </div>
  )
}
