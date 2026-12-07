/**
 * Signature visuelle déterministe d'un open mat : à partir de son identifiant
 * (slug), on tire une famille de motif et ses réglages. Même slug => même motif,
 * partout sur le site.
 */

export type SignatureKind = 'blason' | 'anneaux' | 'ondes' | 'flux'

export interface Signature {
  kind: SignatureKind
  /** Code court affiché sous le motif (ex. "A7F3"). */
  code: string
  seed: number
  /** réglages communs, tous dans [0, 1[ — interprétés par chaque famille */
  p: number[]
}

const KINDS: SignatureKind[] = ['blason', 'anneaux', 'ondes', 'flux']

export const SIGNATURE_LABEL: Record<SignatureKind, string> = {
  blason: 'Blason',
  anneaux: 'Anneaux',
  ondes: 'Ondes',
  flux: 'Flux',
}

/** Hash FNV-1a 32 bits. */
function hash(str: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function prng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function getSignature(id: string): Signature {
  const seed = hash(id)
  const rand = prng(seed)
  const kind = KINDS[seed % KINDS.length]
  const p = Array.from({ length: 8 }, rand)
  const code = seed.toString(16).toUpperCase().padStart(8, '0').slice(0, 4)
  return { kind, code, seed, p }
}
