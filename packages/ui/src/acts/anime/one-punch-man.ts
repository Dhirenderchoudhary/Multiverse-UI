import { blade, ease, ink, lerp, noise, puff, tau, wedges, type XY } from '../../render/brush'
import { fist } from '../../render/props'
import { byDistance, inkOf, kick, others, rest, span, type Act } from '../stage'

/** Nothing. Nothing. Then there is no page. */
export const onePunchMan: Act = (a) => {
  const { s, front: c, hit, seed } = a,
    K = inkOf(s),
    punch = 820,
    home = 2050
  a.pieces.forEach((p) => {
    p.k = 60
    p.c = 14
    p.to.sx = p.to.sy = 0.965
  })
  a.at(punch, () => {
    a.flash()
    a.stop(190)
    a.shake(44)
    a.cue('boom', 1.8, 0.8)
    a.cue('thud', 1.4, 0.7)
    for (const p of others(a)) {
      const way = Math.atan2(p.y - hit[1], p.x - hit[0] + 60)
      p.k = 26
      p.c = 9
      p.to.x = Math.cos(way) * 1500
      p.to.y = Math.sin(way) * 420 - 120
      p.to.r = (noise(p.i, seed) - 0.5) * 900
      kick(p, 2600, way)
    }
  })
  a.at(punch + 520, () => others(a).forEach((p) => (p.opacity = 0)))
  const back = byDistance(others(a)),
    gap = Math.min(70, 700 / back.length)
  back.forEach((p, i) => {
    const when = home + i * gap
    a.at(when, () => {
      p.opacity = 1
      p.to = rest()
      p.p = { ...rest(), y: -(p.y + p.h) - 60, r: (noise(p.i, seed + 1) - 0.5) * 40 }
      p.v = { x: 0, y: 900, r: 0, sx: 0, sy: 0 }
      p.k = 190
      p.c = 17
    })
    a.at(when + 170, () => {
      p.v.sy = -2.6
      p.v.sx = 1.6
      a.cue('thud', 0.45, 1 + noise(p.i, seed) * 0.5)
      a.shake(4)
    })
  })
  return {
    ms: home + back.length * gap + 420,
    say: punch,
    front(m) {
      c.translate(hit[0], hit[1])
      // A very small fist, on its way.
      if (m < punch) {
        const k = span(m, punch - 260, 260) ** 3
        fist(c, 26 + k * 70, 0, 20 + k * 26, 0, s.secondary, K)
        return
      }
      const u = span(m, punch, 760)
      if (u < 1) {
        const wide = (1 - u) ** 1.3
        // One straight line through everything, to the horizon.
        const cone = Array.from({ length: 9 }, (_, i): XY => [lerp(40, 2200, (i / 8) * ease(u * 3)), 0])
        ink(
          c,
          blade(cone, (q) => (60 + 900 * q) * wide),
          s.primary,
          K,
          3,
        )
        c.fillStyle = '#fff'
        c.fill(blade(cone, (q) => (34 + 520 * q) * wide))
        c.fillStyle = K
        c.fill(
          wedges(46, [150 + 260 * u, 110 + 190 * u], [1500, 1000], 16 * (1 - u), seed + Math.floor(m / 62)),
        )
        for (let i = 0; i < 4; i++) {
          const k = span(m, punch + i * 60, 560)
          if (k <= 0 || k >= 1) continue
          const x = 120 + i * 190 + ease(k) * 420,
            y = 70 + ease(k) * (330 + i * 60),
            ring = new Path2D()
          ring.ellipse(x, 0, y * 0.3, y, 0, 0, tau)
          ring.ellipse(x, 0, y * 0.3 * (0.7 + k * 0.28), y * (0.84 + k * 0.15), 0, 0, tau)
          ink(c, ring, i % 2 ? s.primary : '#fff', K, 3)
        }
        fist(c, 130, 0, 92 * (1 - span(m, punch + 420, 300)), 0, s.secondary, K)
      }
      // What is left is a quiet round hole in the clouds.
      const calm = span(m, punch + 380, 420) * (1 - span(m, home + 100, 420))
      if (calm > 0.02)
        for (let i = 0; i < 26; i++) {
          const e = (i / 26) * tau + m / 5200
          puff(
            c,
            Math.cos(e) * (440 + noise(i, seed) * 80),
            Math.sin(e) * (250 + noise(i, seed + 1) * 50),
            (40 + noise(i, seed + 2) * 34) * calm,
            '#fff',
            '#ffe9ae',
            K,
            i,
          )
        }
    },
  }
}
