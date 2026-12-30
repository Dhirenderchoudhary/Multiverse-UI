import { blade, crescent, ease, ink, lerp, noise, tau, twinkle, type XY } from '../../render/brush'
import { inside, kick, now, rest, send, smooth, span, type Act } from '../stage'

/** The lasso goes round the lot, pulls tight, and nothing leaves until she says so. */
export const amazonWarrior: Act = (a) => {
  const { s, front: c, seed, hit } = a,
    marks = a.pieces
  const cx = marks.reduce((n, p) => n + p.x, 0) / marks.length,
    cy = marks.reduce((n, p) => n + p.y, 0) / marks.length
  const wide = Math.max(...marks.map((p) => Math.abs(p.x - cx) + p.w / 2)) + 30,
    tall = Math.max(...marks.map((p) => Math.abs(p.y - cy) + p.h / 2)) + 26
  const pull = 620,
    free = 1650
  a.cue('whoosh', 1, 0.8)
  a.at(pull, () => {
    a.cue('whoosh', 1.1, 1.3)
    a.cue('thud', 0.9)
    a.shake(12)
    marks.forEach((p) => {
      p.k = 210
      p.c = 15
      send(p, lerp(cx, p.x, 0.52), lerp(cy, p.y, 0.62))
      p.to.r = (noise(p.i, seed) - 0.5) * 30
      p.to.sx = p.to.sy = 0.86
    })
  })
  a.at(1100, () => {
    a.cue('sparkle', 1)
    marks.forEach((p) => (p.filter = 'sepia(.7) saturate(2.4) brightness(1.12)'))
  })
  a.at(free, () => {
    a.flash()
    a.cue('slash', 1)
    a.cue('clang', 0.8)
    a.shake(20)
    marks.forEach((p) => {
      p.to = rest()
      p.filter = ''
      p.c = 9
      kick(p, 1500, Math.atan2(p.y - cy, p.x - cx), 160)
    })
  })
  const rope = (rx: number, ry: number, from: number, to: number, w: number, m: number) => {
    const loop = crescent(rx, ry, from, to, w, 0.08)
    ink(c, loop, s.secondary, '#4b2a02', 2.4)
    c.save()
    c.clip(loop)
    c.strokeStyle = '#9a5b08'
    c.lineWidth = 2.6
    c.beginPath()
    for (let i = 0; i < 130; i++) {
      const e = (i / 130) * tau + m * 0.0009
      c.moveTo(Math.cos(e) * rx - 6, Math.sin(e) * ry - 6)
      c.lineTo(Math.cos(e) * rx + 6, Math.sin(e) * ry + 6)
    }
    c.stroke()
    c.restore()
  }
  return {
    ms: free + 420,
    say: pull,
    front(m) {
      const tight = smooth(span(m, pull, 240)),
        out = span(m, free, 400)
      c.save()
      c.translate(cx, cy)
      const throwIn = ease(span(m, 0, 420)),
        rx = lerp(wide, wide * 0.6, tight) * throwIn * (1 + out * 0.9),
        ry = lerp(tall, tall * 0.68, tight) * throwIn * (1 + out * 0.9)
      if (out < 1 && throwIn > 0.05) {
        const turn = m < pull ? m * 0.006 : pull * 0.006
        c.rotate(-0.06 + Math.sin(m / 130) * 0.03 * (1 - tight))
        rope(rx, ry, turn, turn + tau * 0.998, 11 * (1 - out), m)
        if (tight > 0.4) {
          rope(rx * 1.02, ry * 0.42, 0, Math.PI, 10 * (1 - out), m)
          rope(rx * 1.02, ry * 0.42, Math.PI, tau, 10 * (1 - out), m)
        }
      }
      c.restore()
      if (out <= 0) {
        const end: XY = [cx + rx * 0.7, cy + ry * 0.72]
        ink(
          c,
          blade([hit, [(hit[0] + end[0]) / 2, (hit[1] + end[1]) / 2 + 30 * (1 - tight)], end], () => 7),
          s.secondary,
          '#4b2a02',
          2,
        )
      }
      if (inside(m, 1100, 560))
        marks.forEach((p) => {
          const [x, y] = now(p),
            k = span(m, 1100 + noise(p.i, seed) * 240, 320)
          if (k > 0 && k < 1)
            ink(c, twinkle(x + p.w * 0.3, y - p.h * 0.3, 40 * Math.sin(k * Math.PI)), '#fff', s.primary, 1.8)
        })
    },
  }
}
