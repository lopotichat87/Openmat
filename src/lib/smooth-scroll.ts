import type Lenis from 'lenis'

/** Instance Lenis partagée (créée par RootLayout) pour pouvoir bloquer / débloquer le scroll. */
let instance: Lenis | null = null

export const setLenis = (l: Lenis | null) => {
  instance = l
}
export const getLenis = () => instance

/** Bloque le scroll de la page (menu plein écran, modales…). */
export function lockScroll(locked: boolean) {
  if (locked) instance?.stop()
  else instance?.start()
  document.documentElement.style.overflow = locked ? 'hidden' : ''
}
