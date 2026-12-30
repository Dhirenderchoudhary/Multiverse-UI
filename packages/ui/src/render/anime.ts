import { arcs, ring, ripples, ray, tau, speed, wave, slash, type Paint } from './brush'
export const anime: Record<string, Paint> = {
  chakra: (b) => {
    const { c, t, r, s } = b
    c.rotate(t * 8)
    for (let i = 0; i < 8; i++) {
      c.rotate(1.2)
      c.save()
      c.scale(1, 0.4)
      ring(c, r, '#0abee8', 2)
      c.restore()
    }
    ring(c, r * 0.45, s.secondary, 2, 3)
  },
  'dragon-ball': (b) => {
    const { c, t, r, s } = b
    for (let i = 0; i < 19; i++) {
      c.save()
      c.translate(Math.sin(i) * r * 0.64, r * 0.45)
      ray(
        c,
        Math.cos(i * 9) * r * 0.47,
        -r * (1 + Math.abs(Math.sin(t * 17 + i)) * 0.6),
        11,
        i % 2 ? s.primary : s.secondary,
      )
      c.restore()
    }
    c.scale(1, 0.35)
    ripples(b, 2)
  },
  'jujutsu-kaisen': (b) => {
    const { c, t, s, r } = b
    for (const col of ['#0c75ff', '#ff1a48']) {
      c.rotate(Math.PI)
      c.save()
      c.translate(r * Math.cos(t * 5), 0)
      ring(c, r * 0.54, col, 9)
      c.restore()
    }
    ring(c, r, s.primary, 4)
  },
  'demon-slayer': (b) => {
    wave(b, 2)
    slash(b, 1)
  },
  'one-piece': (b) => {
    const { c, t } = b
    c.scale(1.3 + Math.sin(t * 14) * 0.4, 0.8)
    arcs(b, 4)
    ripples(b, 2)
  },
  'attack-on-titan': (b) => {
    const { c, r, t, s } = b
    for (let i = 0; i < 2; i++) {
      c.rotate(Math.PI)
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(r * 0.5, Math.sin(t * 15) * r * 0.47, r * 1.7, -r * 0.7)
      c.strokeStyle = '#181b22'
      c.lineWidth = 4
      c.stroke()
      c.strokeStyle = s.secondary
      c.lineWidth = 1
      c.stroke()
    }
    speed(b, 6)
  },
  bleach: (b) => slash(b, 3),
  'solo-leveling': (b) => {
    const { c, r, t, s } = b
    c.scale(1, 0.7)
    c.rotate(t * 3)
    c.setLineDash([12, 4])
    ripples(b, 4, 7)
    c.setLineDash([])
    for (let i = 0; i < 10; i++) {
      c.rotate(tau / 10)
      c.save()
      c.translate(r, 0)
      ring(c, 8, s.secondary, 3, 3)
      c.restore()
    }
  },
  'my-hero-academia': (b) => {
    arcs(b, 5)
    b.c.rotate(1.3)
    speed(b, 9)
  },
  'chainsaw-man': (b) => {
    const { c, r, t, s } = b
    c.rotate(t * 7)
    for (let i = 0; i < 18; i++) {
      c.rotate(tau / 18)
      c.save()
      c.translate(r * 0.6, 0)
      ray(c, 21, 16, 10, s.primary)
      c.restore()
    }
    slash(b, 1)
  },
  'hunter-x-hunter': (b) => {
    b.c.rotate(b.t * 5)
    ripples(b, 4, 5)
    arcs(b, 2)
  },
  'classic-anime': (b) => {
    const { c, r, s } = b
    for (let i = 0; i < 24; i++) {
      c.rotate(tau / 24)
      ray(c, r * (i % 2 ? 1.3 : 0.72), 0, 10, i % 2 ? '#191622' : s.secondary)
    }
    ring(c, r * 0.49, s.primary, 6)
  },
}
