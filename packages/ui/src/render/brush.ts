import type { Settings, Gesture } from '../types'
export type Paint = (b: Brush) => void
export interface Brush {
  c: CanvasRenderingContext2D
  s: Settings
  g: Gesture
  t: number
  r: number
  seed: number
}
export const tau = Math.PI * 2
export function ring(c: CanvasRenderingContext2D, r: number, color: string, w = 2, n = 0) {
  c.beginPath()
  if (n) {
    for (let i = 0; i <= n; i++) c.lineTo(r * Math.cos((tau * i) / n), r * Math.sin((tau * i) / n))
  } else c.arc(0, 0, Math.abs(r), 0, tau)
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke()
}
export function ray(c: CanvasRenderingContext2D, x: number, y: number, w: number, color: string) {
  c.beginPath()
  c.moveTo(0, -w)
  c.lineTo(x, y)
  c.lineTo(0, w)
  c.fillStyle = color
  c.fill()
}
export function arcs({ c, s, t, r, seed }: Brush, n: number, reach = 1) {
  for (let i = 0; i < n; i++) {
    c.save()
    c.rotate((i * tau) / n + seed)
    const path = new Path2D()
    let y = 0
    for (let j = 0; j < 12; j++) {
      const x = (j * r * reach) / 10
      y = Math.sin((j + 1) * (i + 13) * seed + Math.floor(t * 9)) * r * 0.115
      path.lineTo(x, y)
      if (j === 4 || j === 7) {
        path.lineTo(x + r * 0.08, y - r * 0.13)
        path.lineTo(x + r * 0.22, y - r * 0.22)
        path.moveTo(x, y)
      }
    }
    c.strokeStyle = s.primary
    c.lineWidth = 5 * (1 - t)
    c.stroke(path)
    c.strokeStyle = 'white'
    c.lineWidth = 1.7 * (1 - t)
    c.stroke(path)
    c.restore()
  }
}
export function ripples({ c, s, r, t }: Brush, n = 3, sides = 0) {
  for (let i = 0; i < n; i++) {
    c.rotate(t + i)
    ring(c, r * (1 - 0.22 * i), i % 2 ? s.secondary : s.primary, Math.max(0.3, (1 - t) * (5 - i)), sides)
  }
}
export function slash({ c, s, t, r }: Brush, n = 2) {
  for (let i = 0; i < n; i++) {
    c.rotate((i ? 1.5 : -0.8) + t * 0.9)
    c.beginPath()
    c.moveTo(-r * 1.3, 0)
    c.quadraticCurveTo(0, -r * 0.65, r * 1.5, 0)
    c.quadraticCurveTo(0, -r * 0.22, -r * 1.3, 0)
    c.fillStyle = i % 2 ? s.secondary : s.primary
    c.fill()
    c.strokeStyle = '#140f1d'
    c.lineWidth = 1.7
    c.stroke()
  }
}
export function speed({ c, s, r, t }: Brush, n = 13) {
  for (let i = 0; i < n; i++) {
    c.save()
    c.translate(-r * (0.1 + Math.cos(i * 18) * 0.6), Math.sin(i * 16) * r * 0.44)
    ray(c, r * (1.2 + Math.cos(i)), 0, (1 - t) * (2 + (i % 3)), i % 2 ? s.primary : s.secondary)
    c.restore()
  }
}
export function wave({ c, s, r, t }: Brush, n = 3) {
  for (let i = 0; i < n; i++) {
    c.rotate(tau / n + t * 1.5)
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(r * 0.6, 0, r * 0.45, -r, r, -r * 0.25)
    c.bezierCurveTo(r * 0.5, -r * 0.56, r * 0.9, r * 0.33, 0, 0)
    c.fillStyle = i % 2 ? s.secondary : s.primary
    c.fill()
    c.strokeStyle = 'white'
    c.lineWidth = 2
    c.stroke()
  }
}
