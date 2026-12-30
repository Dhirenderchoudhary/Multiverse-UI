import { blade, blast, ease, ink, noise, sector, star, tau, type XY } from '../../render/brush'
import { byDistance, inkOf, inside, kick, now, others, span, type Act } from '../stage'

/** Repulsors pick off every element, nearest first. */
export const arcReactor: Act = (a) => {
  const { s, front: c, hit, seed } = a,
    K = inkOf(s),
    marks = byDistance(others(a)),
    gap = Math.min(95, 900 / marks.length)
  a.cue('rise', 0.5, 1.6)
  const shots = marks.map((p, i) => ({ p, when: 330 + i * gap }))
  for (const { p, when } of shots)
    a.at(when, () => {
      kick(p, 1250, p.a, noise(p.i, seed) > 0.5 ? 260 : -260)
      p.filter = 'brightness(1.5) saturate(1.6)'
      a.shake(6)
      a.cue('beam', 0.75, 0.85 + noise(p.i, seed) * 0.5)
      a.at(when + 130, () => (p.filter = ''))
    })
  const end = 330 + marks.length * gap
  a.at(end + 60, () => {
    a.flash()
    a.stop(70)
    a.shake(20)
    a.cue('boom', 1)
    marks.forEach((p) => kick(p, 900, p.a, 90))
  })
  return {
    ms: end + 480,
    front(m) {
      c.translate(hit[0], hit[1])
      const spin = m * 0.006,
        size = 30 * ease(m / 260) * (1 - span(m, end + 200, 200))
      if (size > 1) {
        for (let i = 0; i < 6; i++)
          ink(
            c,
            sector(size * 1.2, size * 1.8, spin + (i * tau) / 6, spin + (i * tau) / 6 + 0.7),
            s.primary,
            K,
            2,
          )
        ink(c, star(12, size, size, 0.8, seed), '#dffbff', K, 2)
      }
      for (const { p, when } of shots) {
        if (!inside(m, when - 20, 190)) continue
        const [x, y] = now(p),
          k = span(m, when - 20, 190),
          wide = 26 * (1 - k)
        const line: XY[] = [
          [0, 0],
          [x - hit[0], y - hit[1]],
        ]
        ink(
          c,
          blade(line, (u) => wide * (0.5 + u * 0.6)),
          s.secondary,
          K,
          2.4,
        )
        c.fillStyle = '#f3feff'
        c.fill(blade(line, (u) => wide * 0.5 * (0.5 + u * 0.6)))
        c.save()
        c.translate(x - hit[0], y - hit[1])
        blast(c, 84, 74, k, seed + p.i, s.secondary, K, '#f3feff', 11)
        c.restore()
      }
      blast(c, 560, 430, span(m, end + 60, 420), seed, s.primary, K, '#dffbff', 22)
    },
  }
}
