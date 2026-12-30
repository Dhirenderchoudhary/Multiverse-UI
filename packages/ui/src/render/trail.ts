import { follow, type Joint } from '../physics'
import type { Gesture, Settings } from '../types'

export type Trail = { points: Joint[]; x: number; y: number; last: number; settings: Settings }

export function pull(previous: Trail | undefined, g: Gesture, s: Settings, now: number): Trail {
  const n = Math.max(3, Math.min(24, Math.round(s.trail)))
  const points =
    previous && previous.points.length === n && now - previous.last < 175
      ? previous.points
      : Array.from({ length: n }, (_, i) => ({
          x: g.x - (g.vx || 0) * 2.8 * (i + 1),
          y: g.y - (g.vy || 0) * 2.8 * (i + 1),
          vx: 0,
          vy: 0,
        }))
  return { points, x: g.x, y: g.y, last: now, settings: s }
}

export function ribbon(c: CanvasRenderingContext2D, trail: Trail, now: number, dt: number) {
  const { points, x, y, last, settings: s } = trail
  const fade = 1 - Math.max(0, now - last) / (145 + points.length * 12)
  if (fade <= 0) return false
  follow(points, x, y, dt, s.gravity)
  const electric = ['speed-force', 'thunder-god', 'my-hero-academia', 'hunter-x-hunter'].includes(s.power)
  c.save()
  c.lineCap = s.universe === 'anime' ? 'round' : 'butt'
  let px = x,
    py = y
  for (const [i, p] of points.entries()) {
    const taper = 1 - i / points.length
    const wobble = electric
      ? Math.sin(i * 59 + Math.floor(now / 55)) * Math.min(7, Math.hypot(p.vx, p.vy) / 180) * taper
      : 0
    const nx = p.x + wobble,
      ny = p.y - wobble
    c.globalAlpha = fade * taper * Math.min(s.reducedFlash ? 0.32 : 0.92, s.intensity)
    c.beginPath()
    c.moveTo(px, py)
    c.lineTo(nx, ny)
    c.strokeStyle = s.primary
    c.lineWidth = (s.universe === 'anime' ? 10 : electric ? 5 : 3) * taper
    c.stroke()
    c.strokeStyle = s.universe === 'dc' ? s.secondary : '#fff'
    c.lineWidth = 1.3 * taper
    c.stroke()
    if (s.power === 'web-slinger' || s.power === 'speed-force' || s.universe === 'anime') {
      c.beginPath()
      c.moveTo(px, py + 7 * taper)
      c.lineTo(nx, ny + 7 * taper)
      c.strokeStyle = s.secondary
      c.stroke()
    }
    px = nx
    py = ny
  }
  c.restore()
  return true
}
