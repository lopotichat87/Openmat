import { useSyncExternalStore } from 'react'
import { getDataVersion, subscribeData } from '@/lib/data-version'

/** Numéro de version des données : change à chaque ajout, modification ou suppression. */
export function useStoreVersion() {
  return useSyncExternalStore(subscribeData, getDataVersion)
}
