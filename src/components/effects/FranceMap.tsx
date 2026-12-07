import { useRef } from 'react'
import {
  CORSICA_OUTLINE,
  FRANCE_BOUNDS,
  FRANCE_OUTLINE,
  LNG_SCALE,
  pointInPolygon,
} from '@/data/geo/france-outline'
import { fbm } from './noise'
import { useCanvasLoop } from './use-canvas-loop'

export interface MapPoint {
  lat: number
  lng: number
}

interface Props {
  className?: string
  points?: MapPoint[]
  cell?: number
  rgb?: [number, number, number]
}

interface Cell {
  x: number
  y: number
  /** position normalisée 0–1 (balayage d'apparition ouest → est) */
  nx: number
  seed: number
  hot: number // 0 = territoire, >0 = open mat (intensité)
}

/**
 * Carte de France en pixels : chaque cellule dont le centre tombe dans le contour
 * s'allume et scintille au gré d'un bruit animé ; chaque open mat respire et émet
 * une onde de pixels. Apparition en balayage ouest → est ; le pointeur repousse les pixels.
 */
export function FranceMap({ className, points = [], cell = 9, rgb = [198, 244, 50] }: Props) {
  const state = useRef<{ cells: Cell[]; hot: { x: number; y: number }[]; size: number }>({ cells: [], hot: [], size: cell })

  const ref = useCanvasLoop(
    ({ width, height }) => {
      const pad = 28
      const { minLng, maxLng, minLat, maxLat } = FRANCE_BOUNDS
      const geoW = (maxLng - minLng) * LNG_SCALE
      const geoH = maxLat - minLat
      const scale = Math.min((width - pad * 2) / geoW, (height - pad * 2) / geoH)
      // taille de cellule adaptée pour garder ~45 colonnes sur la largeur de la carte
      const size = Math.max(5, Math.min(cell, Math.floor((geoW * scale) / 45)))
      const offX = (width - geoW * scale) / 2
      const offY = (height - geoH * scale) / 2

      const toPx = (lng: number, lat: number) => ({
        x: offX + (lng - minLng) * LNG_SCALE * scale,
        y: offY + (maxLat - lat) * scale,
      })
      const toGeo = (x: number, y: number) => ({
        lng: (x - offX) / (LNG_SCALE * scale) + minLng,
        lat: maxLat - (y - offY) / scale,
      })

      const hot = points
        .filter((p) => p.lat > minLat && p.lat < maxLat && p.lng > minLng && p.lng < maxLng)
        .map((p) => toPx(p.lng, p.lat))

      const cells: Cell[] = []
      const cols = Math.floor(width / size)
      const rows = Math.floor(height / size)
      const ox = (width - cols * size) / 2
      const oy = (height - rows * size) / 2
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = ox + c * size
          const y = oy + r * size
          const { lng, lat } = toGeo(x + size / 2, y + size / 2)
          if (!pointInPolygon(lng, lat, FRANCE_OUTLINE) && !pointInPolygon(lng, lat, CORSICA_OUTLINE)) continue
          let h = 0
          for (const p of hot) {
            if (p.x >= x && p.x < x + size && p.y >= y && p.y < y + size) h++
          }
          cells.push({ x, y, nx: c / cols, seed: Math.random(), hot: h })
        }
      }
      state.current = { cells, hot, size }
    },
    ({ ctx, width, height, time, pointer }) => {
      ctx.clearRect(0, 0, width, height)
      const { cells, hot, size } = state.current
      const [r, g, b] = rgb
      const t = time * 0.25

      const R = 110 // rayon de répulsion, comme le hero
      for (const c of cells) {
        // balayage d'apparition
        const appear = Math.min(1, Math.max(0, (time * 0.9 - c.nx - c.seed * 0.15) * 4))
        if (appear <= 0) continue
        const cx = c.x + size / 2
        const cy = c.y + size / 2
        let a: number
        if (c.hot) {
          // l'open mat "respire"
          a = 0.75 + 0.25 * Math.sin(time * 3 + c.seed * 6)
        } else {
          const n = fbm(c.x * 0.012 + t, c.y * 0.018 - t * 0.6, t * 0.5)
          a = 0.12 + Math.max(0, n - 0.45) * 1.4 + c.seed * 0.08
          // onde de pixels qui se propage autour de chaque open mat
          if (time > 1.4) {
            for (let i = 0; i < hot.length; i++) {
              const d = Math.hypot(cx - hot[i].x, cy - hot[i].y)
              if (d > size * 6) continue
              const phase = (time * 0.5 + i * 0.37) % 1
              const ring = phase * size * 6
              const w = 1 - Math.abs(d - ring) / (size * 1.2)
              if (w > 0) a += w * (1 - phase) * 0.7
            }
          }
        }
        // répulsion au pointeur, comme les particules du hero
        let dx = 0
        let dy = 0
        if (pointer.active) {
          const vx = cx - pointer.x
          const vy = cy - pointer.y
          const d2 = vx * vx + vy * vy
          if (d2 < R * R) {
            const d = Math.sqrt(d2) || 1
            const push = (1 - d / R) ** 2 * 22
            dx = (vx / d) * push
            dy = (vy / d) * push
          }
        }
        ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, a) * appear})`
        ctx.fillRect(c.x + 1 + dx, c.y + 1 + dy, size - 2, size - 2)
      }
    },
    { maxDpr: 2 },
  )

  return <canvas ref={ref} aria-hidden className={className} />
}
