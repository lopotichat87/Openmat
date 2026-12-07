import { useMemo, useRef } from 'react'
import { getSignature, prng, type Signature } from './mat-signature'
import { fbm } from './noise'
import { useCanvasLoop } from './use-canvas-loop'

interface Props {
  /** Identifiant stable de l'open mat (slug). */
  id: string
  className?: string
  cell?: number
  rgb?: [number, number, number]
  /** Répulsion au pointeur (désactivable pour les petites vignettes). */
  interactive?: boolean
}

interface Grid {
  cols: number
  rows: number
  ox: number
  oy: number
  /** graine individuelle de chaque cellule */
  seeds: Float32Array
  /** masque du blason (1 = cellule pleine) */
  mask: Uint8Array
}


/**
 * Champ de pixels unique pour un open mat. Quatre familles :
 * - blason  : motif symétrique gauche/droite, comme un écusson de club
 * - anneaux : ondes concentriques carrées ou en losange depuis un point
 * - ondes   : bandes obliques ondulées, angle et rythme propres
 * - flux    : bruit organique avec son propre décalage et sa propre dérive
 */
export function MatSignature({ id, className, cell = 8, rgb = [198, 244, 50], interactive = true }: Props) {
  const sig = useMemo<Signature>(() => getSignature(id), [id])
  const grid = useRef<Grid>({
    cols: 0,
    rows: 0,
    ox: 0,
    oy: 0,
    seeds: new Float32Array(0),
    mask: new Uint8Array(0),
  })

  const ref = useCanvasLoop(
    ({ width, height }) => {
      const cols = Math.floor(width / cell)
      const rows = Math.floor(height / cell)
      const rand = prng(sig.seed)
      const seeds = new Float32Array(cols * rows)
      for (let i = 0; i < seeds.length; i++) seeds[i] = rand()

      // blason : blocs aléatoires sur une moitié, recopiés en miroir
      const mask = new Uint8Array(cols * rows)
      if (sig.kind === 'blason') {
        const block = 2 + Math.floor(sig.p[0] * 3)
        const bc = Math.ceil(cols / block)
        const br = Math.ceil(rows / block)
        const density = 0.38 + sig.p[1] * 0.22
        const bits: number[] = []
        for (let i = 0; i < Math.ceil(bc / 2) * br; i++) bits.push(rand() < density ? 1 : 0)
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            let bx = Math.floor(x / block)
            const by = Math.floor(y / block)
            if (bx >= Math.ceil(bc / 2)) bx = bc - 1 - bx
            mask[y * cols + x] = bits[by * Math.ceil(bc / 2) + bx] ?? 0
          }
        }
      }
      grid.current = { cols, rows, ox: (width - cols * cell) / 2, oy: (height - rows * cell) / 2, seeds, mask }
    },
    ({ ctx, width, height, time, pointer }) => {
      ctx.clearRect(0, 0, width, height)
      const { cols, rows, ox, oy, seeds, mask } = grid.current
      const [r, g, b] = rgb
      const p = sig.p
      const R = 100
      const appear = Math.min(1, time / 0.8)

      // réglages dérivés de la signature
      const cx = cols * (0.2 + p[2] * 0.6)
      const cy = rows * (0.2 + p[3] * 0.6)
      const freq = 0.35 + p[4] * 0.5
      const speed = 0.6 + p[5] * 1.2
      const angle = p[6] * Math.PI
      const ca = Math.cos(angle)
      const sa = Math.sin(angle)
      const diamond = p[7] > 0.5

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x
          const s = seeds[i]
          let a = 0
          switch (sig.kind) {
            case 'blason': {
              a = mask[i] ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * speed * 1.5 + s * 9)) : s < 0.04 ? 0.15 : 0
              break
            }
            case 'anneaux': {
              const dx = Math.abs(x - cx)
              const dy = Math.abs(y - cy)
              const d = diamond ? dx + dy : Math.max(dx, dy)
              const v = 0.5 + 0.5 * Math.sin(d * freq - time * speed)
              a = v > 0.6 ? (v - 0.6) * 2.5 : 0
              break
            }
            case 'ondes': {
              const u = x * ca + y * sa
              const w = -x * sa + y * ca
              const v = 0.5 + 0.5 * Math.sin(u * freq * 0.8 + Math.sin(w * 0.25 + time * 0.8) * 2 - time * speed)
              a = v > 0.62 ? (v - 0.62) * 2.6 : 0
              break
            }
            case 'flux': {
              const v = fbm(x * 0.08 * (0.6 + p[4]) + p[2] * 50 + time * 0.1 * ca, y * 0.12 + p[3] * 50 + time * 0.1 * sa, time * 0.15)
              const thr = 0.5 + p[7] * 0.08
              a = v > thr ? 0.3 + (v - thr) * 4 : 0
              break
            }
          }
          if (a <= 0.02) continue
          a = Math.min(1, a + s * 0.08) * appear

          let px = ox + x * cell
          let py = oy + y * cell
          if (interactive && pointer.active) {
            const vx = px + cell / 2 - pointer.x
            const vy = py + cell / 2 - pointer.y
            const d2 = vx * vx + vy * vy
            if (d2 < R * R) {
              const d = Math.sqrt(d2) || 1
              const push = (1 - d / R) ** 2 * 20
              px += (vx / d) * push
              py += (vy / d) * push
            }
          }
          ctx.fillStyle = `rgba(${r},${g},${b},${a})`
          ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2)
        }
      }
    },
    { maxDpr: 2 },
  )

  return <canvas ref={ref} aria-hidden className={className} />
}
