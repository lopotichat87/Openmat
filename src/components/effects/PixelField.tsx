import { useRef } from 'react'
import { fbm } from './noise'
import { useCanvasLoop } from './use-canvas-loop'

interface Props {
  className?: string
  cell?: number
  rgb?: [number, number, number]
  /** Seuil du bruit au-dessus duquel une cellule s'allume. */
  threshold?: number
  speed?: number
}

/** Grille de carrés qui s'allument au gré d'un bruit animé — un "tatami" de pixels. */
export function PixelField({ className, cell = 9, rgb = [198, 244, 50], threshold = 0.66, speed = 1 }: Props) {
  const grid = useRef({ cols: 0, rows: 0, seeds: new Float32Array(0) })

  const ref = useCanvasLoop(
    ({ width, height }) => {
      const cols = Math.ceil(width / cell)
      const rows = Math.ceil(height / cell)
      const seeds = new Float32Array(cols * rows)
      for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random()
      grid.current = { cols, rows, seeds }
    },
    ({ ctx, width, height, time, pointer }) => {
      ctx.clearRect(0, 0, width, height)
      const { cols, rows, seeds } = grid.current
      const t = time * 0.12 * speed
      const [r, g, b] = rgb
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const v = fbm(x * 0.06 + t, y * 0.11 - t * 0.5, t * 0.7)
          let lit = v - threshold + seeds[y * cols + x] * 0.12
          if (pointer.active) {
            const dx = x * cell - pointer.x
            const dy = y * cell - pointer.y
            const d = Math.sqrt(dx * dx + dy * dy)
            if (d < 90) lit += (1 - d / 90) * 0.25
          }
          if (lit <= 0) continue
          ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, 0.35 + lit * 5)})`
          ctx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2)
        }
      }
    },
    { maxDpr: 2 },
  )

  return <canvas ref={ref} aria-hidden className={className} />
}
