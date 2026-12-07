import clsx from 'clsx'
import type { ReactNode } from 'react'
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

const selectCls =
  'h-11 w-full appearance-none rounded-tag border hairline bg-carbon px-3 text-[15px] text-chalk outline-none transition-colors hover:border-chalk/40 focus:border-tatami bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2710%27 height=%276%27%3E%3Cpath d=%27M1 1l4 4 4-4%27 stroke=%27%23eee9df%27 fill=%27none%27/%3E%3C/svg%3E")] bg-[position:right_12px_center] bg-no-repeat pr-8'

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
              <select
                id="f-region"
                className={selectCls}
                value={region?.slug ?? ''}
                onChange={(e) => onChange({ region: e.target.value || undefined, department: undefined })}
              >
                <option value="">Toutes les régions</option>
                {REGIONS.map((r) => (
                  <option key={r.code} value={r.slug}>
                    {r.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="lg:col-span-4">
            <Field label="Département" htmlFor="f-dept">
              <select
                id="f-dept"
                className={selectCls}
                value={value.department ?? ''}
                onChange={(e) => onChange({ department: e.target.value || undefined })}
              >
                <option value="">Tous les départements</option>
                {departments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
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
          <select
            id="f-disc"
            className={selectCls}
            value={value.discipline ?? 'all'}
            onChange={(e) => onChange({ discipline: e.target.value as OpenMatFilters['discipline'] })}
          >
            <option value="all">Toutes</option>
            {Object.entries(DISCIPLINE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="lg:col-span-3">
        <Field label="Jour" htmlFor="f-day">
          <select
            id="f-day"
            className={selectCls}
            value={value.day ?? 'all'}
            onChange={(e) => onChange({ day: e.target.value as OpenMatFilters['day'] })}
          >
            <option value="all">Tous les jours</option>
            {WEEKDAYS.map((d) => (
              <option key={d} value={d}>
                {d.charAt(0).toUpperCase() + d.slice(1)}
              </option>
            ))}
          </select>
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
