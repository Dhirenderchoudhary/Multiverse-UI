import { blade, blast, ease, ink, noise, star, tau, type XY } from '../../render/brush'
import { inkOf, others, span, type Act } from '../stage'

/** A ground slam. The floor cracks and everything lands crooked. */
export const gammaRage: Act = (a) => {
  const { s, front: c, back, hit, box, seed } = a,
    K = inkOf(s)
  if (a.hero) {
    a.hero.to.y = -58
    a.hero.to.sx = 1.12
    a.hero.to.sy = 1.12
    a.hero.k = 340
  }
  a.cue('rise', 0.5, 1.8)
  a.at(330, () => {
    a.flash()
    a.stop(110)
    a.shake(38)
    a.cue('boom', 1.5, 0.8)
    if (a.hero) {
      a.hero.to = { x: 0, y: 14, r: 0, sx: 1.2, sy: 0.72 }
      a.hero.p.y = 10
      a.hero.v.y = 500
    }
  })
  for (const p of others(a))
    a.at(340 + p.d * 0.42, () => {
      p.k = 120
      p.c = 9
      p.v.y = -Math.max(420, 1500 - p.d * 1.1)
      p.v.r = (noise(p.i, seed) - 0.5) * 620
      p.to.r = (noise(p.i, seed + 2) - 0.5) * 22
      p.to.y = 9 + noise(p.i, seed + 4) * 14
      a.cue('thud', 0.35, 0.7 + noise(p.i, seed) * 0.5)
    })
  a.at(1750, () => a.cue('clang', 0.35, 0.7))
  const reach = Math.hypot(box.w, box.h) * 0.62
  const cracks = Array.from({ length: 11 }, (_, i) => {
    const e = (i / 11) * tau + noise(i, seed) * 0.5
    return Array.from({ length: 9 }, (_, j): XY => {
      const d = (j / 8) * reach * (0.55 + noise(i, seed + 1) * 0.45),
        bend = (noise(i * 9 + j, seed) - 0.5) * 0.5
      return [Math.cos(e + bend) * d, Math.sin(e + bend) * d * 0.8]
    })
  })
  return {
    ms: 1750,
    say: 330,
    back(m) {
      if (m < 330) return
      back.translate(hit[0], hit[1])
      const grow = ease(span(m, 330, 200)),
        close = 1 - span(m, 1400, 340)
      for (const line of cracks) {
        const part = line.slice(0, Math.max(2, Math.ceil(line.length * grow)))
        ink(
          back,
          blade(part, (u) => 17 * (1 - u) * close + 0.6),
          K,
          K,
          1,
        )
        back.fillStyle = s.primary
        back.fill(blade(part, (u) => 6 * (1 - u) * close))
      }
    },
    front(m) {
      const k = span(m, 330, 420)
      if (k <= 0 || k >= 1) return
      c.translate(hit[0], hit[1])
      const r = 70 + 300 * ease(k)
      blast(c, 520, 300, k, seed, s.secondary, K, '#f6ffd8', 20)
      for (let i = 0; i < 12; i++) {
        const e = noise(i, seed) * tau,
          d = r * (0.6 + noise(i, seed + 3)),
          q = (10 + noise(i, seed + 4) * 18) * (1 - k)
        const x = Math.cos(e) * d * 1.3,
          y = Math.sin(e) * d * 0.7 - 230 * k * (1 - k) * 2
        c.save()
        c.translate(x, y)
        c.rotate(m * 0.01 + i)
        ink(c, star(5, q, q, 0.8, i), i % 2 ? '#8b8577' : s.primary, K, 2.4)
        c.restore()
      }
    },
  }
}
