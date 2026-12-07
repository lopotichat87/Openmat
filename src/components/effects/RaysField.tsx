import { useRef } from 'react'
import { useCanvasLoop } from './use-canvas-loop'

/** Rayons lumineux qui partent du centre et tournent lentement (fond du footer). */
export function RaysField({ className, count = 16 }: { className?: string; count?: number }) {
  const rays = useRef<{ angle: number; speed: number; width: number; offset: number }[]>([])

  const ref = useCanvasLoop(
    () => {
      rays.current = Array.from({ length: count }, (_, i) => ({
        angle: (i / count) * Math.PI * 2 + Math.random() * 0.3,
        speed: (Math.random() - 0.5) * 0.04,
        width: 1 + Math.random() * 2.5,
        offset: 120 + Math.random() * 120,
      }))
    },
    ({ ctx, width, height, time, pointer }) => {
      ctx.clearRect(0, 0, width, height)
      const cx = width / 2 + (pointer.active ? (pointer.x - width / 2) * 0.04 : 0)
      const cy = height / 2 + (pointer.active ? (pointer.y - height / 2) * 0.04 : 0)
      const len = Math.hypot(width, height)
      for (const ray of rays.current) {
        const a = ray.angle + time * ray.speed
        const x0 = cx + Math.cos(a) * ray.offset
        const y0 = cy + Math.sin(a) * ray.offset
        const x1 = cx + Math.cos(a) * len
        const y1 = cy + Math.sin(a) * len
        const grad = ctx.createLinearGradient(x0, y0, x1, y1)
        grad.addColorStop(0, 'rgba(198,244,50,0)')
        grad.addColorStop(0.15, 'rgba(198,244,50,0.85)')
        grad.addColorStop(1, 'rgba(198,244,50,0.15)')
        ctx.strokeStyle = grad
        ctx.lineWidth = ray.width
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(x1, y1)
        ctx.stroke()
      }
    },
  )

  return <canvas ref={ref} aria-hidden className={className} />
}
