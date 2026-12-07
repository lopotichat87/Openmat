import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import type { OpenMatFilters } from '@/lib/types'

/**
 * Les filtres vivent dans l'URL (partageable, bouton retour OK).
 * Paramètres FR : q, region, departement, tenue, discipline, jour, gratuit.
 */
const KEYS: Record<keyof OpenMatFilters, string> = {
  q: 'q',
  region: 'region',
  department: 'departement',
  attire: 'tenue',
  discipline: 'discipline',
  day: 'jour',
  free: 'gratuit',
}

export function useFiltersFromUrl() {
  const [params, setParams] = useSearchParams()

  const filters = useMemo<OpenMatFilters>(
    () => ({
      q: params.get(KEYS.q) ?? undefined,
      region: params.get(KEYS.region) ?? undefined,
      department: params.get(KEYS.department) ?? undefined,
      attire: (params.get(KEYS.attire) as OpenMatFilters['attire']) ?? 'all',
      discipline: (params.get(KEYS.discipline) as OpenMatFilters['discipline']) ?? 'all',
      day: (params.get(KEYS.day) as OpenMatFilters['day']) ?? 'all',
      free: params.get(KEYS.free) === '1' || undefined,
    }),
    [params],
  )

  const update = useCallback(
    (patch: Partial<OpenMatFilters>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch) as [keyof OpenMatFilters, unknown][]) {
            const key = KEYS[k]
            if (v === undefined || v === '' || v === 'all' || v === false) next.delete(key)
            else next.set(key, v === true ? '1' : String(v))
          }
          return next
        },
        { replace: true, preventScrollReset: true },
      )
    },
    [setParams],
  )

  const reset = useCallback(() => setParams({}, { replace: true, preventScrollReset: true }), [setParams])

  return { filters, update, reset }
}
