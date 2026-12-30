import { arcs, ring, ripples, ray, tau, speed, wave, type Paint } from './brush'
export const dc: Record<string, Paint> = {
  'dark-vigilante': (b) => {
    const { c, t, r, s } = b
    c.rotate(t * 4)
    ray(c, r * 1.7, 0, r * 0.33, s.secondary + '99')
    c.setLineDash([r * 0.2, 6])
    ring(c, r, s.primary, 4)
    c.setLineDash([])
    ring(c, r * 0.75, s.secondary)
    for (let i = 0; i < 4; i++) {
      c.rotate(tau / 4)
      c.fillStyle = s.primary
      c.fillRect(r * 0.5, -2, r * 0.7, 4)
    }
  },
  'solar-strength': (b) => {
    const { c, r, s } = b
    ripples(b, 3)
    for (let i = 0; i < 2; i++) {
      c.rotate(Math.PI)
      ray(c, r * 2, 0, 11, s.secondary)
      ray(c, r * 2, 0, 5, '#fff9cd')
    }
  },
  'speed-force': (b) => {
    speed(b, 20)
    arcs(b, 3, 1.55)
  },
  'emerald-constructs': (b) => {
    const { c, t, r, s } = b
    c.rotate(t * 3)
    c.scale(Math.abs(Math.cos(t * 6)) + 0.05, 1)
    ripples(b, 4, 4)
    ring(c, r * 1.3, s.secondary, 2, 8)
  },
  'amazon-warrior': (b) => {
    const { c, s, r, t } = b
    c.rotate(t * 5)
    ring(c, r, s.primary, 8)
    ring(c, r * 0.7, s.secondary, 4, 5)
    c.scale(1, 0.34)
    ring(c, 1.45 * r, s.secondary, 5)
  },
  'ocean-king': (b) => {
    const { c, r, s } = b
    c.scale(1, 0.65)
    wave(b, 4)
    ring(c, r, s.primary, 3)
  },
  'chaos-carnival': (b) => {
    const { c, t, r, s } = b
    c.rotate(Math.floor(t * 10) * 0.3)
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8)
      c.save()
      c.translate(r * 0.83, 0)
      c.rotate(t * 17 + i)
      c.fillStyle = i % 2 ? s.primary : s.secondary
      c.fillRect(-9, -15, 18, 30)
      ring(c, 7, 'white', 2, 4)
      c.restore()
    }
  },
  'cosmic-tyrant': ({ c, s, r, t }) => {
    c.rotate(t)
    for (let i = 0; i < 3; i++) {
      c.rotate(tau / 3)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(r * 0.45, 0)
      c.lineTo(r * 0.45, r * 0.4)
      c.lineTo(r * 1.6, r * 0.4)
      c.strokeStyle = s.primary
      c.lineWidth = 9
      c.stroke()
      c.strokeStyle = s.secondary
      c.lineWidth = 3
      c.stroke()
    }
  },
}
