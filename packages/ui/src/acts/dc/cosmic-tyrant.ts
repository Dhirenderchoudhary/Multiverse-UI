import { blade, crescent, ease, glow, ink, noise, tau } from '../../render/brush'
import { inkOf, others, rest, span, type Act } from '../stage'

/** Gravity does the talking. Everything ends up on the floor. */
export const cosmicTyrant: Act = (a) => {
  const { s, front: c, back, hit, box, seed } = a,
    K = inkOf(s),
    stand = 2300
  const marks = others(a).sort((p, q) => q.y - p.y)
  a.cue('rise', 0.7, 0.6)
  a.at(420, () => {
    a.flash()
    a.stop(130)
    a.shake(24)
    a.cue('boom', 1.5, 0.7)
  })
  const landed = new Set<number>()
  marks.forEach((p, i) =>
    a.at(430 + i * 28, () => {
      p.fall = { g: 5200, floor: box.y + box.h - p.h / 2 - 6 - Math.min(90, i * 7) }
      p.v.x = (noise(i, seed) - 0.5) * 340
      p.v.r = (noise(i, seed + 1) - 0.5) * 90
    }),
  )
  if (a.hero) {
    a.hero.to.sx = a.hero.to.sy = 1.18
    a.hero.to.y = -12
    a.hero.k = 90
  }
  a.at(stand, () => {
    a.cue('whoosh', 0.8, 0.6)
    marks.forEach((p) => {
      p.fall = undefined
      p.k = 90
      p.c = 12
      p.to = rest()
    })
  })
  return {
    ms: stand + 200,
    say: 420,
    step() {
      for (const p of marks) {
        if (!p.fall) continue
        if (p.y + p.p.y > p.fall.floor - 2 && !landed.has(p.i)) {
          landed.add(p.i)
          a.cue('thud', 0.7, 0.7 + noise(p.i, seed) * 0.5)
          a.shake(13)
          p.p.sy = 0.78
          p.p.sx = 1.07
        }
        if (landed.has(p.i)) p.p.sy += (0.94 - p.p.sy) * 0.08
      }
    },
    back(m) {
      const k = span(m, 420, 200) * (1 - span(m, stand, 200))
      back.globalAlpha = 0.5 * k
      for (let i = 0; i < 26; i++) {
        const x = box.x + noise(i, seed) * box.w,
          y = box.y + ((m * 1.6 + noise(i, seed + 1) * box.h * 2) % (box.h + 200)) - 100
        back.fillStyle = i % 3 ? s.primary : s.secondary
        back.fill(
          blade(
            [
              [x, y - 90],
              [x, y + 90],
            ],
            (u) => 6 * Math.sin(u * Math.PI),
          ),
        )
      }
    },
    front(m) {
      c.translate(hit[0], hit[1])
      const k = span(m, 0, 420)
      if (k < 1) {
        const r = 250 * (1 - k) + 30
        ink(c, crescent(r * 1.4, r, 0, tau * 0.999, 16 * k, 0.1), s.primary, K, 3)
      }
      const wave = span(m, 420, 360)
      if (wave > 0 && wave < 1) {
        const r = 60 + 640 * ease(wave)
        ink(c, crescent(r, r * 0.6, 0, tau * 0.999, 42 * (1 - wave), 0.1), s.secondary, '#2a0502', 4)
      }
      const e = (0.5 + Math.sin(m / 80) * 0.12) * (1 - span(m, stand, 200))
      glow(c, 190, 120, s.primary, e * 0.7)
    },
  }
}
