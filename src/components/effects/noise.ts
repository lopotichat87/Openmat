/** Bruit de valeur 3D léger (x, y, temps) + fbm, suffisant pour des formes organiques. */
const PERM = new Uint8Array(512)
{
  const p = Array.from({ length: 256 }, (_, i) => i)
  let seed = 1337
  for (let i = 255; i > 0; i--) {
    seed = (seed * 16807) % 2147483647
    const j = seed % (i + 1)
    ;[p[i], p[j]] = [p[j], p[i]]
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]
}

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const hash = (x: number, y: number, z: number) => PERM[PERM[PERM[x & 255] + (y & 255)] + (z & 255)] / 255

export function noise3(x: number, y: number, z: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const zi = Math.floor(z)
  const u = fade(x - xi)
  const v = fade(y - yi)
  const w = fade(z - zi)
  const x0 = lerp(hash(xi, yi, zi), hash(xi + 1, yi, zi), u)
  const x1 = lerp(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u)
  const x2 = lerp(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u)
  const x3 = lerp(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u)
  return lerp(lerp(x0, x1, v), lerp(x2, x3, v), w)
}

export function fbm(x: number, y: number, z: number): number {
  return noise3(x, y, z) * 0.6 + noise3(x * 2.1, y * 2.1, z * 1.3) * 0.28 + noise3(x * 4.3, y * 4.3, z) * 0.12
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
