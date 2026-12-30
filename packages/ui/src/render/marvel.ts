import { arcs, ring, ripples, tau, wave, type Paint } from './brush'
function connect(
  c: CanvasRenderingContext2D,
  anchors: [number, number][],
  x: number,
  y: number,
  t: number,
  electric: boolean,
) {
  for (const [endX, endY] of anchors) {
    const dx = endX - x,
      dy = endY - y
    c.beginPath()
    c.moveTo(0, 0)
    if (electric) {
      for (let i = 1; i < 16; i++)
        c.lineTo(
          (dx * i) / 16 + Math.sin(i * 35 + Math.floor(t * 18)) * 8,
          (dy * i) / 16 + Math.sin(i * 17 + Math.floor(t * 18)) * 14,
        )
      c.lineTo(dx, dy)
      c.lineWidth = 3
      c.strokeStyle = '#0079ff'
      c.stroke()
      c.lineWidth = 1
      c.strokeStyle = 'white'
    } else c.quadraticCurveTo(dx * 0.5, dy * 0.5 + (1 - t) * Math.sin(t * 18) * 45, dx, dy)
    c.stroke()
  }
}
export const marvel: Record<string, Paint> = {
  'arc-reactor': (b) => {
    const { c, t, r, s } = b
    c.rotate(t * 2)
    for (let j = 0; j < 3; j++) {
      c.setLineDash([r * (0.38 - 0.06 * j), r * 0.11])
      ring(c, r * (1 - 0.16 * j), [s.primary, '#00dafa', s.secondary][j], (1 - t) * (6 - j))
      c.rotate(-t * 5)
    }
    c.setLineDash([])
    ring(c, r * 0.42, '#1fe2ff', 4, 3)
    for (let i = 0; i < 12; i++) {
      c.rotate(tau / 12)
      c.fillStyle = s.secondary
      c.fillRect(r * 0.82, -2, r * 0.16, 4)
    }
  },
  'web-slinger': ({ c, r, t, g }) => {
    c.strokeStyle = '#182035'
    c.lineWidth = 2
    const wobble = 1 + Math.sin(t * 18) * 0.22
    for (let i = 0; i < 9; i++) {
      c.rotate(tau / 9)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(r * 1.6, 0)
      for (let j = 1; j <= 4; j++) {
        const a = r * j * 0.29 * wobble
        c.moveTo(a, 0)
        c.quadraticCurveTo(a * 0.62, a * 0.24, a * 0.766, a * 0.643)
      }
      c.stroke()
    }
    if (g.anchors) connect(c, g.anchors, g.x, g.y, t, false)
  },
  'mystic-portal': ({ c, r, t, s }) => {
    c.rotate(t * 3)
    ring(c, r, s.primary, 5)
    ring(c, r * 0.94, s.secondary, 2)
    ring(c, r * 0.64, s.primary)
    for (let i = 0; i < 4; i++) {
      c.rotate(tau / 12)
      ring(c, r * 0.91, s.secondary, 2, 3)
    }
    for (let i = 0; i < 18; i++) {
      c.rotate(tau / 18)
      c.save()
      c.translate(r * 0.77, 0)
      c.rotate(i * t)
      ring(c, r * 0.07, s.secondary, 2, 3 + (i % 4))
      c.restore()
    }
  },
  'thunder-god': (b) => {
    arcs(b, 6, 1.2)
    if (b.g.anchors) connect(b.c, b.g.anchors, b.g.x, b.g.y, b.t, true)
  },
  'gamma-rage': (b) => {
    const { c, r, seed } = b
    c.scale(1, 0.58)
    ripples(b, 2)
    for (let i = 0; i < 9; i++) {
      c.rotate(tau / 9)
      c.beginPath()
      c.moveTo(0, 0)
      for (let j = 1; j <= 6; j++) c.lineTo(r * j * 0.26, Math.sin(i + j * seed) * r * 0.12)
      c.lineTo(r * 0.46, 0.2)
      c.fillStyle = '#16111a'
      c.fill()
    }
  },
  vibranium: (b) => {
    const { c, r, s, t } = b
    c.rotate(t)
    for (let i = 0; i < 6; i++) {
      c.rotate(tau / 6)
      c.save()
      c.translate(r * 0.7, 0)
      ring(c, r * 0.36, s.primary, 3, 6)
      c.restore()
    }
    ripples(b, 2, 6)
  },
  'chaos-magic': (b) => {
    b.c.scale(1, 0.8)
    wave(b, 5)
  },
  'cosmic-infinity': ({ c, r, t }) => {
    for (const color of ['#7c49ff', '#f42f43', '#ffbe1b', '#18c8ff', '#33df64', '#ff7412']) {
      c.rotate(tau / 6)
      c.save()
      c.scale(1, 0.27 + t * 0.35)
      c.translate(r * 0.34, 0)
      ring(c, r * 0.72, color, 3)
      c.restore()
    }
  },
  symbiote: ({ c, r, t, s }) => {
    for (let i = 0; i < 9; i++) {
      c.rotate(tau / 9)
      c.beginPath()
      c.moveTo(0, -r * 0.12)
      const y = r * Math.sin(12 * t + i) * 0.7
      c.bezierCurveTo(r * 0.45, y, r * 0.6, -y, r, 0)
      c.bezierCurveTo(r * 0.65, -y * 0.6, r * 0.4, y, 0, r * 0.1)
      c.fillStyle = s.primary
      c.fill()
    }
  },
}
