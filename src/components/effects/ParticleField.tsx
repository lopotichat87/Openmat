import { useRef } from 'react'
import { fbm } from './noise'
import { useCanvasLoop } from './use-canvas-loop'

interface Props {
  className?: string
  /** Couleur des particules (RGB). */
  rgb?: [number, number, number]
  /** Densité : nombre de particules pour 10 000 px². */
  density?: number
}

/**
 * Nuage de particules plein écran : des milliers de points qui ne s'allument
 * que le long des courbes de niveau d'un bruit animé — d'où les formes
 * organiques en "vagues" qui dérivent lentement. Le pointeur repousse les points.
 */
export function ParticleField({ className, rgb = [198, 244, 50], density = 110 }: Props) {
  const pts = useRef<Float32Array>(new Float32Array(0))

  const ref = useCanvasLoop(
    ({ width, height }) => {
      const count = Math.min(42000, Math.round(((width * height) / 10000) * density))
      const arr = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) {
        arr[i * 3] = Math.random() * width
        arr[i * 3 + 1] = Math.random() * height
        arr[i * 3 + 2] = Math.random() // graine individuelle
      }
      pts.current = arr
    },
    ({ ctx, width, height, time, pointer }) => {
      ctx.clearRect(0, 0, width, height)
      const arr = pts.current
      const n = arr.length / 3
      const t = time * 0.06
      const scale = (1 / Math.max(width, height)) * 2.6
      const intro = Math.min(1, time / 1.6)
      const [r, g, b] = rgb
      const R = 140
      // trois passes d'opacité pour limiter les changements de fillStyle
      const buckets: number[][] = [[], [], []]

      for (let i = 0; i < n; i++) {
        let x = arr[i * 3]
        let y = arr[i * 3 + 1]
        const s = arr[i * 3 + 2]
        const v = fbm(x * scale + t * 0.4, y * scale - t * 0.25, t)
        // bandes de contour multiples => formations en rubans
        const band = Math.abs(((v * 3.2) % 1) - 0.5)
        const thr = 0.13 + s * 0.07
        if (band > thr) continue
        const strength = 1 - band / thr
        if (pointer.active) {
          const dx = x - pointer.x
          const dy = y - pointer.y
          const d2 = dx * dx + dy * dy
          if (d2 < R * R) {
            const d = Math.sqrt(d2) || 1
            const push = (1 - d / R) ** 2 * 38
            x += (dx / d) * push
            y += (dy / d) * push
          }
        }
        // fondu vers le bas du hero, comme le site de référence
        const fadeY = 1 - Math.max(0, (y / height - 0.72) / 0.28)
        const a = strength * fadeY * intro
        if (a < 0.08) continue
        buckets[a > 0.66 ? 2 : a > 0.33 ? 1 : 0].push(x, y)
      }

      const alphas = [0.35, 0.65, 1]
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = `rgba(${r},${g},${b},${alphas[k]})`
        const list = buckets[k]
        for (let j = 0; j < list.length; j += 2) ctx.fillRect(list[j], list[j + 1], 1.6, 1.6)
      }
    },
    { maxDpr: 1.5 },
  )

  return <canvas ref={ref} aria-hidden className={className} />
}
