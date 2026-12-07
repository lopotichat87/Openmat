/**
 * Compteur de changements des données (ajout, modification, suppression,
 * ou mise à jour reçue en direct). Les écrans abonnés se rechargent quand il bouge.
 */
let version = 0
const listeners = new Set<() => void>()

export function bumpData() {
  version++
  listeners.forEach((l) => l())
}

export function subscribeData(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const getDataVersion = () => version
