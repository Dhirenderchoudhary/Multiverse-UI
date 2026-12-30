import { blade, blast, crescent, ease, ink, lerp, noise, tau, type XY } from '../../render/brush'
import { shield } from '../../render/props'
import { inkOf, kick, others, span, type Act, type Piece } from '../stage'

/** One throw. It finds every element by itself and comes home. */
export const starShield: Act = (a) => {
  const { s, front: c, hit, seed } = a,
    K = inkOf(s)
  const left = others(a),
    marks: Piece[] = []
  let at: XY = hit
  while (left.length && marks.length < 13) {
    // A good ricochet crosses the page. The nearest neighbour would only look like a rattle.
    left.sort(
      (p, q) =>
        Math.abs(Math.hypot(p.x - at[0], p.y - at[1]) - 320) -
        Math.abs(Math.hypot(q.x - at[0], q.y - at[1]) - 320),
    )
    const next = left.shift()!
    marks.push(next)
    at = [next.x, next.y]
  }
  const gap = Math.max(95, Math.min(170, 1500 / marks.length)),
    first = 360,
    home = first + (marks.length + 1) * gap
  const stops: XY[] = [hit, ...marks.map((p): XY => [p.x, p.y]), hit]
  a.cue('rise', 0.5, 1.5)
  a.at(first, () => {
    a.cue('whoosh', 1, 1.3)
    a.shake(6)
  })
  marks.forEach((p, i) =>
    a.at(first + (i + 1) * gap, () => {
      const way = Math.atan2(stops[i + 1][1] - stops[i][1], stops[i + 1][0] - stops[i][0])
      kick(p, 1150, way, noise(i, seed) > 0.5 ? 420 : -420)
      a.cue('clang', 0.7, 1 + i * 0.06)
      a.shake(6)
    }),
  )
  a.at(home, () => {
    a.stop(70)
    a.shake(16)
    a.cue('thud', 1.1)
    a.cue('clang', 0.8, 0.8)
    if (a.hero) kick(a.hero, 700, Math.PI / 2)
  })
  return {
    ms: home + 420,
    say: first + gap,
    front(m) {
      const leg = Math.min(marks.length + 1, Math.max(0, (m - first) / gap)),
        i = Math.min(marks.length, Math.floor(leg)),
        k = leg - i
      const pos = (n: number, u: number): XY => [
        lerp(stops[n][0], stops[n + 1][0], u),
        lerp(stops[n][1], stops[n + 1][1], u),
      ]
      const [x, y] = pos(i, k),
        size = 46 * ease(m / 260) * (1 - span(m, home + 160, 200))
      if (leg > 0 && m < home) {
        // The streak it leaves bends at every wall.
        for (const [back, tone] of [
          [1, s.primary],
          [0, s.secondary],
        ] as const) {
          const n = i - back
          if (n < 0) continue
          ink(
            c,
            blade(
              [pos(n, back ? k * 0.8 : 0), pos(n, back ? 1 : k)],
              (u) => (back ? 26 * (1 - k) : 54) * u + 2,
            ),
            tone,
            K,
            2,
          )
        }
      }
      marks.forEach((_, j) => {
        const u = span(m, first + (j + 1) * gap - 10, 260)
        if (u <= 0 || u >= 1) return
        c.save()
        c.translate(stops[j + 1][0], stops[j + 1][1])
        blast(c, 96, 84, u, seed + j, '#ffe14a', K, '#fff', 11)
        c.restore()
      })
      shield(c, x, y, size, m * 0.05, [s.secondary, s.primary], K)
      c.translate(hit[0], hit[1])
      const wave = span(m, home, 380)
      for (const [d, tone] of [
        [1, s.secondary],
        [0.8, '#fff'],
        [0.6, s.primary],
      ] as const)
        if (wave > 0 && wave < 1)
          ink(
            c,
            crescent(
              70 + 460 * d * ease(wave),
              50 + 330 * d * ease(wave),
              0,
              tau * 0.999,
              38 * (1 - wave),
              0.1,
            ),
            tone,
            K,
            2.4,
          )
    },
  }
}
