import { blade, blast, chunk, ink, lerp, noise, strike, tau } from '../../render/brush'
import { inkOf, inside, others, rest, span, type Act } from '../stage'

/** The wind from one punch. */
export const myHeroAcademia: Act = (a) => {
  const { s, front: c, hit, box, seed } = a,
    K = inkOf(s),
    dir = hit[0] < box.x + box.w * 0.62 ? 1 : -1,
    blow = 520,
    calm = 1750
  a.cue('rise', 0.9, 1.4)
  if (a.hero) {
    a.hero.k = 200
    a.hero.to = { x: -dir * 34, y: 6, r: -dir * 9, sx: 0.88, sy: 1.1 }
  }
  a.at(blow, () => {
    a.flash()
    a.stop(140)
    a.shake(36)
    a.cue('boom', 1.7, 1)
    a.cue('whoosh', 1.4, 0.5)
    if (a.hero) {
      a.hero.to = rest()
      a.hero.v.x = dir * 1500
    }
    for (const p of others(a)) {
      const near = Math.max(0.35, 1 - p.d / 900)
      p.k = 70
      p.c = 9
      p.to.x = dir * 130 * near
      p.to.y = ((p.y - hit[1]) / 6) * near
      p.to.r = dir * 15 * near
      p.v.x = dir * 1500 * near
    }
  })
  a.at(calm, () => {
    a.cue('whoosh', 0.6, 0.7)
    others(a).forEach((p) => {
      p.to = rest()
      p.k = 130
      p.c = 9
    })
  })
  return {
    ms: calm + 160,
    say: blow,
    step(m, dt) {
      if (m < blow || m > calm) return
      // Everything flutters like washing on a line.
      for (const p of others(a)) {
        p.v.r += Math.sin(m / 34 + p.i * 1.3) * 5200 * dt
        p.v.y += Math.sin(m / 41 + p.i) * 5200 * dt
      }
      a.shake(7 * (1 - span(m, blow, calm - blow)))
    },
    front(m) {
      const beat = Math.floor(m / 62)
      c.save()
      c.translate(hit[0], hit[1])
      if (m < blow + 200) {
        const k = span(m, 0, blow) * (1 - span(m, blow, 200))
        for (let i = 0; i < 6; i++) {
          const e = noise(i, beat + seed) * tau,
            w = (a.hero?.w ?? 90) * 0.5
          strike(
            c,
            [Math.cos(e) * w, Math.sin(e) * 26],
            [Math.cos(e + 0.7) * (w + 46), Math.sin(e + 0.7) * 72],
            13 * k,
            beat + i,
            ['#063d28', s.secondary, '#fff'],
            5,
          )
        }
      }
      const k = span(m, blow, 460)
      if (k > 0 && k < 1) {
        blast(c, 460, 380, k, seed, s.secondary, K, '#fff', 18)
      }
      c.restore()
      if (inside(m, blow, calm - blow)) {
        const fade = 1 - span(m, blow + 500, calm - blow - 500)
        for (let i = 0; i < 30; i++) {
          const y = box.y - 20 + noise(i, seed) * (box.h + 40),
            u = (m / 330 + noise(i, seed + 1) * 3) % 1,
            x = hit[0] + dir * lerp(-80, box.w + 160, u),
            len = 110 + noise(i, seed + 2) * 230
          c.fillStyle = i % 4 ? '#fff' : s.secondary
          const gust = blade(
            [
              [x - dir * len, y - ((y - hit[1]) / 9) * 0.4],
              [x, y],
            ],
            (q) => (4 + noise(i, seed + 3) * 8) * q * fade,
          )
          ink(c, gust, i % 4 ? '#fff' : s.secondary, K, i % 3 ? 0 : 1.4)
        }
        for (let i = 0; i < 12; i++) {
          const u = (m / 520 + noise(i, seed + 6)) % 1
          chunk(
            c,
            hit[0] + dir * u * (box.w + 100),
            box.y + box.h - 14 - Math.sin(u * Math.PI) * 90 * noise(i, seed + 7),
            (5 + noise(i, seed + 8) * 8) * fade,
            m * 0.012 + i,
            ['#fff', s.secondary, s.primary],
            K,
          )
        }
      }
    },
  }
}
