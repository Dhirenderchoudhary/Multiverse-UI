import { blade, blast, ease, ink, lerp, noise, star, wedges, type XY } from '../../render/brush'
import { inkOf, inside, kick, others, rest, span, type Act } from '../stage'

/** A rubber arm, twenty times over. */
export const onePiece: Act = (a) => {
  const { s, front: c, hit, seed } = a,
    K = inkOf(s),
    marks = others(a)
  const n = Math.max(16, Math.min(26, marks.length * 2)),
    wind = 420,
    gap = 62,
    end = wind + n * gap
  const blows = Array.from({ length: n }, (_, i) => {
    const p = marks[Math.floor(noise(i, seed) * marks.length)] ?? marks[0]
    return {
      p,
      when: wind + i * gap,
      off: [(noise(i, seed + 1) - 0.5) * p.w * 0.6, (noise(i, seed + 2) - 0.5) * p.h * 0.5] as XY,
    }
  })
  a.cue('boing', 1, 0.6)
  if (a.hero) {
    a.hero.k = 60
    a.hero.to.sx = 0.7
    a.hero.to.sy = 1.3
  }
  a.at(wind, () => {
    if (a.hero) a.hero.to = rest()
  })
  blows.forEach(({ p, when }, i) =>
    a.at(when, () => {
      p.k = 130
      p.c = 8
      kick(p, 860, p.a + (noise(i, seed) - 0.5), (noise(i, seed + 5) - 0.5) * 520)
      p.v.sx = -4
      p.v.sy = 3
      a.shake(8)
      a.cue('thud', 0.5, 1 + noise(i, seed) * 0.7)
    }),
  )
  a.at(end + 240, () => {
    a.flash()
    a.stop(110)
    a.shake(34)
    a.cue('boom', 1.5, 1)
    marks.forEach((p) => kick(p, 2100, p.a, (noise(p.i, seed) - 0.5) * 700))
  })
  const fist = (x: number, y: number, e: number, size: number, bend: number) => {
    const dx = x - hit[0],
      dy = y - hit[1]
    const arm: XY[] = [hit, [hit[0] + dx * 0.5 - dy * bend, hit[1] + dy * 0.5 + dx * bend], [x, y]]
    ink(
      c,
      blade(arm, () => size * 0.62),
      '#ffd2a8',
      K,
      2.6,
    )
    c.save()
    c.translate(x, y)
    c.rotate(e)
    const hand = new Path2D()
    hand.roundRect(-size * 0.55, -size * 0.72, size * 1.3, size * 1.44, size * 0.42)
    ink(c, hand, '#ffd2a8', K, 2.8)
    c.strokeStyle = K
    c.lineWidth = 2.4
    c.beginPath()
    for (const y0 of [-0.34, 0, 0.34]) {
      c.moveTo(size * 0.72, y0 * size)
      c.lineTo(size * 0.26, y0 * size)
    }
    c.stroke()
    c.restore()
  }
  return {
    ms: end + 560,
    say: end + 240,
    front(m) {
      blows.forEach(({ p, when, off }, i) => {
        const k = span(m, when - 62, 190)
        if (k <= 0 || k >= 1) return
        const out = k < 0.4 ? ease(k / 0.4) : 1 - (k - 0.4) / 0.6
        const x = lerp(hit[0], p.x + off[0], out),
          y = lerp(hit[1], p.y + off[1], out)
        fist(x, y, p.a, 25, (noise(i, seed + 3) - 0.5) * 0.4)
        if (inside(m, when, 125)) {
          c.save()
          c.translate(p.x + off[0], p.y + off[1])
          const r = 46 * ease(span(m, when - 30, 100))
          ink(c, star(9, r, r, 0.5, i), i % 2 ? s.secondary : '#ff9d2e', K, 2.6)
          ink(c, star(9, r * 0.55, r * 0.55, 0.55, i + 1), '#fff', K, 0)
          c.restore()
        }
      })
      const last = span(m, end + 240, 320)
      if (last > 0 && last < 1) {
        c.translate(hit[0], hit[1])
        const r = 110 + 520 * ease(last)
        blast(c, 700, 520, last, seed, s.secondary, K, '#fff', 22)
        c.fillStyle = s.primary
        c.fill(wedges(26, [r * 0.7, r * 0.5], [r * 1.5, r * 1.1], 12 * (1 - last), seed))
      }
    },
  }
}
