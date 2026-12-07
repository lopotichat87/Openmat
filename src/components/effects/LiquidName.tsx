import { useEffect, useRef, useState } from 'react'
import { useCanvasLoop } from './use-canvas-loop'

interface Props {
  text: string
  className?: string
  /** Taille d'une cellule (px). */
  cell?: number
  rgb?: [number, number, number]
}

/** Sur-échantillonnage du masque de texte, pour une déformation plus douce. */
const SS = 3

interface Mask {
  cols: number
  rows: number
  ox: number
  oy: number
  w: number
  h: number
  /** couverture du texte (0–1) sur une grille cols*SS × rows*SS */
  data: Float32Array
}

/**
 * Rasterise le texte : plus grande taille de police (1 à 3 lignes) qui tient
 * dans la zone, en conservant le nom complet.
 */
function rasterize(text: string, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h)
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (!words.length || !w || !h) return out
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })
  if (!ctx) return out
  const font = (size: number) => `500 ${size}px 'Inter Tight Variable', 'Inter Tight', sans-serif`
  const split = (n: number) => {
    const lines: string[] = []
    const per = Math.ceil(words.length / n)
    for (let i = 0; i < words.length; i += per) lines.push(words.slice(i, i + per).join(' '))
    return lines
  }

  let best = { size: 0, lines: [text] }
  for (let n = 1; n <= Math.min(3, words.length); n++) {
    const lines = split(n)
    for (let size = Math.floor(h * 0.9); size >= 6; size--) {
      ctx.font = font(size)
      const lw = Math.max(...lines.map((l) => ctx.measureText(l).width))
      if (lw <= w * 0.86 && lines.length * size * 1.02 <= h * 0.66) {
        if (size > best.size) best = { size, lines }
        break
      }
    }
  }
  if (!best.size) return out

  ctx.fillStyle = '#fff'
  ctx.font = font(best.size)
  ctx.textBaseline = 'middle'
  const lh = best.size * 1.02
  const top = h / 2 - ((best.lines.length - 1) * lh) / 2
  best.lines.forEach((l, i) => ctx.fillText(l, w * 0.07, top + i * lh))
  const px = ctx.getImageData(0, 0, w, h).data
  for (let i = 0; i < w * h; i++) out[i] = px[i * 4 + 3] / 255
  return out
}

function LiquidCanvas({ text, className, cell = 4, rgb = [198, 244, 50] }: Props) {
  const mask = useRef<Mask>({ cols: 0, rows: 0, ox: 0, oy: 0, w: 0, h: 0, data: new Float32Array(0) })

  const ref = useCanvasLoop(
    ({ width, height }) => {
      const cols = Math.floor(width / cell)
      const rows = Math.floor(height / cell)
      const w = cols * SS
      const h = rows * SS
      mask.current = {
        cols,
        rows,
        ox: (width - cols * cell) / 2,
        oy: (height - rows * cell) / 2,
        w,
        h,
        data: rasterize(text, w, h),
      }
    },
    ({ ctx, width, height, time, pointer }) => {
      ctx.clearRect(0, 0, width, height)
      const { cols, rows, ox, oy, w, h, data } = mask.current
      const [r, g, b] = rgb
      // forte agitation à l'arrivée, puis une ondulation douce et continue
      const amp = 1 + 5 * Math.exp(-time * 1.4)
      const t = time
      const pcx = (pointer.x - ox) / cell
      const pcy = (pointer.y - oy) / cell

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          // champ de vagues : deux houles croisées + un léger tourbillon
          let u = x + Math.sin(y * 0.22 + t * 1.7) * 1.4 * amp + Math.sin((x + y) * 0.07 + t * 0.9) * 1.2
          let v = y + Math.sin(x * 0.11 + t * 1.3) * 1.1 * amp + Math.cos(x * 0.05 - t * 0.7) * 0.8

          // onde circulaire depuis le pointeur
          if (pointer.active) {
            const dx = x - pcx
            const dy = y - pcy
            const d = Math.sqrt(dx * dx + dy * dy)
            if (d < 30) {
              const k = Math.sin(d * 0.7 - t * 7) * 2.4 * (1 - d / 30)
              u += (dx / (d || 1)) * k
              v += (dy / (d || 1)) * k
            }
          }

          const sx = Math.round(u * SS + SS / 2)
          const sy = Math.round(v * SS + SS / 2)
          if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue
          const cov = data[sy * w + sx]
          if (cov < 0.35) continue

          // reflets qui glissent à la surface
          const shine = 0.78 + 0.22 * Math.sin(x * 0.18 - y * 0.12 + t * 2.2)
          ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, cov * shine)})`
          ctx.fillRect(ox + x * cell + 0.5, oy + y * cell + 0.5, cell - 1, cell - 1)
        }
      }
    },
    { maxDpr: 2 },
  )

  return <canvas ref={ref} aria-hidden className={className} />
}

/** Nom (de club) dessiné en pixels qui ondulent comme un liquide. */
export function LiquidName(props: Props) {
  // la police doit être chargée avant de rasteriser le texte
  const [ready, setReady] = useState(() => document.fonts?.status === 'loaded')
  useEffect(() => {
    if (ready) return
    let alive = true
    document.fonts.load("500 20px 'Inter Tight Variable'").finally(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [ready])
  return (
    <>
      <span className="sr-only">{props.text}</span>
      {ready ? <LiquidCanvas {...props} /> : <div aria-hidden className={props.className} />}
    </>
  )
}
