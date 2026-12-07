import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from './noise'

export interface LoopContext {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  dpr: number
  time: number
  pointer: { x: number; y: number; active: boolean }
}

/**
 * Gère le cycle de vie d'un canvas animé : DPR, resize, pause hors écran,
 * position du pointeur, et respect de prefers-reduced-motion (1 seule frame).
 */
export function useCanvasLoop(
  setup: (size: { width: number; height: number }) => void,
  draw: (c: LoopContext) => void,
  options: { maxDpr?: number } = {},
) {
  const ref = useRef<HTMLCanvasElement>(null)
  const setupRef = useRef(setup)
  const drawRef = useRef(draw)
  setupRef.current = setup
  drawRef.current = draw

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, options.maxDpr ?? 2)
    const pointer = { x: -9999, y: -9999, active: false }
    let width = 0
    let height = 0
    let raf = 0
    let visible = true
    const start = performance.now()
    const reduced = prefersReducedMotion()

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      setupRef.current({ width, height })
      if (reduced) frame()
    }

    const frame = () => {
      drawRef.current({ ctx, width, height, dpr, time: (performance.now() - start) / 1000, pointer })
    }

    const loop = () => {
      if (visible) frame()
      raf = requestAnimationFrame(loop)
    }

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = e.clientX - rect.left
      pointer.y = e.clientY - rect.top
      pointer.active = pointer.x >= 0 && pointer.y >= 0 && pointer.x <= rect.width && pointer.y <= rect.height
    }

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting))
    io.observe(canvas)
    window.addEventListener('pointermove', onMove, { passive: true })
    resize()
    if (!reduced) raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
    }
  }, [options.maxDpr])

  return ref
}
