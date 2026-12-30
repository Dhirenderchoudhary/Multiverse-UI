import { blast, ease, ink, noise, star, type XY } from '../../render/brush'
import { chain, flames } from '../../render/props'
import { byDistance, inkOf, kick, now, others, span, type Act, type Piece } from '../stage'

/** The chain finds them one by one, and whatever it touches burns. */
export const hellfireRider: Act = (a) => {
  const { s, front: c, back, box, hit, seed } = a,
    K = inkOf(s),
    marks = byDistance(others(a)),
    gap = Math.min(120, 1200 / marks.length),
    out = 300 + marks.length * gap + 700
  const lit = new Set<Piece>(),
    tones = ['#c01804', s.primary, s.secondary, '#fff3c0']
  a.cue('rise', 0.7, 0.6)
  marks.forEach((p, i) => {
    const when = 300 + i * gap
    a.at(when, () => {
      lit.add(p)
      p.filter = 'sepia(.7) saturate(3) hue-rotate(-18deg) brightness(1.08)'
      // Yanked toward the rider, and turned over on the way.
      kick(p, 820, p.a + Math.PI, noise(i, seed) > 0.5 ? 340 : -340)
      a.shake(6)
      a.cue('clang', 0.45, 0.7 + noise(i, seed) * 0.4)
      a.cue('dust', 0.4, 1.4)
    })
  })
  a.at(out, () => {
    a.flash()
    a.stop(70)
    a.shake(24)
    a.cue('boom', 1.2, 0.9)
    for (const p of a.pieces) {
      p.filter = ''
      kick(p, 780, p === a.hero ? -Math.PI / 2 : p.a - 0.4, 200)
    }
    lit.clear()
  })
  return {
    ms: out + 460,
    say: 300,
    step(m) {
      for (const p of lit) p.p.r += Math.sin(m / 24 + p.i) * 0.5
    },
    back(m) {
      const up = ease(m / 700) * (1 - span(m, out, 260))
      flames(back, box.x - 20, box.x + box.w + 20, box.y + box.h, 150 * up, Math.floor(m / 68), tones, K)
    },
    front(m) {
      const beat = Math.floor(m / 68)
      for (const p of lit) {
        const [x, y] = now(p),
          age = ease((m - 300) / 300)
        flames(
          c,
          x - p.w * 0.48,
          x + p.w * 0.48,
          y - p.h * 0.36,
          Math.min(58, 26 + p.h * 0.5) * age,
          beat + p.i,
          tones,
          K,
        )
      }
      marks.forEach((p, i) => {
        const when = 300 + i * gap,
          k = ease((m - when + 90) / 100) * (1 - span(m, when + 130, 150))
        if (k <= 0.02) return
        const [x, y] = now(p),
          dx = (x - hit[0]) * k,
          dy = (y - hit[1]) * k,
          l = Math.hypot(dx, dy) || 1,
          wave = 70 * (1 - span(m, when - 90, 150)) + 8
        const lash = Array.from({ length: 19 }, (_, j): XY => {
          const u = j / 18,
            off = Math.sin(u * 7 + m / 40 + i) * wave * Math.sin(Math.PI * u)
          return [hit[0] + dx * u - (dy / l) * off, hit[1] + dy * u + (dx / l) * off]
        })
        chain(c, lash, 10, '#c9ccd6', K)
        c.save()
        c.translate(hit[0] + dx, hit[1] + dy)
        ink(c, star(10, 34, 34, 0.55, seed + beat), s.secondary, K, 2.4)
        c.restore()
      })
      c.translate(hit[0], hit[1])
      blast(c, 600, 430, span(m, out - 10, 440), seed, s.primary, K, s.secondary, 20)
    },
  }
}
