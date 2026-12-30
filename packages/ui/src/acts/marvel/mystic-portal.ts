import { blade, ease, ink, noise, tau, type XY } from '../../render/brush'
import { byDistance, inkOf, inside, span, type Act } from '../stage'

/** Every element falls through a ring of sparks and out of another one above. */
export const mysticPortal: Act = (a) => {
  const { s, front: c, seed } = a,
    marks = byDistance(a.pieces),
    gap = Math.min(80, 480 / marks.length)
  const trips = marks.map((p, i) => ({ p, when: 180 + i * gap }))
  a.cue('portal', 1)
  for (const { p, when } of trips) {
    p.c = 24
    a.at(when + 190, () => a.cue('whoosh', 0.4, 0.8 + noise(p.i, seed)))
    a.at(when + 830, () => {
      p.clip = ''
      p.p.y = 0
      p.v.y = 620
      p.v.sy = -3.4
      p.v.sx = 1.6
      p.k = 330
      p.c = 14
      a.shake(6)
      a.cue('thud', 0.55, 1 + noise(p.i, seed) * 0.4)
    })
  }
  const ring = (x: number, y: number, rx: number, open: number, m: number) => {
    if (open <= 0) return
    const ry = 19 * open,
      K = inkOf(s)
    c.save()
    c.translate(x, y)
    const mouth = new Path2D()
    mouth.ellipse(0, 0, rx * open, ry, 0, 0, tau)
    for (let i = 0; i < 22; i++) {
      const e = (i / 22) * tau + m * 0.011,
        px = Math.cos(e) * rx * open,
        py = Math.sin(e) * ry,
        len = 14 + noise(i, seed + Math.floor(m / 34)) * 26
      const tip: XY = [px - Math.sin(e) * len, py + Math.cos(e) * len * 0.55 - noise(i, m) * 9]
      ink(
        c,
        blade([[px, py], tip], (u) => 9 * (1 - u)),
        i % 3 ? '#ff8a12' : '#fff2c0',
        K,
        1.4,
      )
    }
    // Another sky shows through the ring.
    const sky = c.createLinearGradient(0, -ry, 0, ry)
    sky.addColorStop(0, '#2b1a7a')
    sky.addColorStop(1, '#b14bff')
    c.lineWidth = 12
    c.strokeStyle = K
    c.stroke(mouth)
    c.lineWidth = 8
    c.strokeStyle = '#ff8a12'
    c.stroke(mouth)
    c.fillStyle = sky
    c.fill(mouth)
    c.lineWidth = 2.6
    c.strokeStyle = '#fff2c0'
    c.stroke(mouth)
    c.restore()
  }
  return {
    ms: 180 + marks.length * gap + 1000,
    step(m) {
      for (const { p, when } of trips) {
        const k = p.w / (p.el.offsetWidth || p.w),
          h = (p.h + 26) / k
        if (inside(m, when + 170, 320)) {
          const drop = span(m, when + 170, 320) ** 2
          p.p.y = p.to.y = drop * h * k
          p.v.y = 0
          p.clip = `inset(-30px -30px ${drop * h - 12}px -30px)`
        } else if (inside(m, when + 490, 170)) {
          p.clip = 'inset(100%)'
        } else if (inside(m, when + 660, 170)) {
          const drop = 1 - span(m, when + 660, 170)
          p.p.y = -drop * h * k
          p.to.y = p.v.y = 0
          p.clip = `inset(${drop * h - 12}px -30px -30px -30px)`
        }
      }
    },
    front(m) {
      for (const { p, when } of trips) {
        const rx = p.w * 0.5 + 16
        ring(p.x, p.y + p.h / 2 + 12, rx, ease(span(m, when, 170)) * (1 - span(m, when + 500, 120)), m)
        ring(p.x, p.y - p.h / 2 - 12, rx, ease(span(m, when + 520, 120)) * (1 - span(m, when + 850, 140)), m)
      }
    },
  }
}
