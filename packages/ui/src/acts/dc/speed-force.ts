import { blade, lerp, noise, strike, tau, type XY } from '../../render/brush'
import { kick, others, smooth, span, type Act } from '../stage'

/** Something laps the page too fast to see and spins whatever it passes. */
export const speedForce: Act = (a) => {
  const { s, front: c, hit, seed } = a,
    marks = others(a).sort((p, q) => p.a - q.a),
    stops: XY[] = [hit, ...marks.map((p): XY => [p.x, p.y])],
    laps = 3,
    total = laps * stops.length,
    long = 1500
  const place = (u: number): XY => {
    const at = Math.max(0, u) * total,
      i = Math.floor(at),
      k = smooth(at - i),
      from = stops[i % stops.length],
      to = stops[(i + 1) % stops.length]
    return [lerp(from[0], to[0], k), lerp(from[1], to[1], k)]
  }
  const run = (m: number) => (m / long) ** 1.5
  marks.forEach((p, i) => {
    p.k = 130
    p.c = 9
    for (let lap = 0; lap < laps; lap++) {
      const when = ((lap * stops.length + i + 1) / total) ** (1 / 1.5) * long
      a.at(when, () => {
        p.v.r += (lap + 1) * 520 * (i % 2 ? 1 : -1)
        kick(p, 420 + lap * 280, noise(i + lap, seed) * tau)
        a.cue('whoosh', 0.35, 1.2 + lap * 0.4)
      })
    }
  })
  a.cue('zap', 1)
  a.at(long, () => {
    a.flash()
    a.shake(22)
    a.stop(60)
    a.cue('boom', 1.1, 1.1)
    a.pieces.forEach((p) => kick(p, 1200, p.a, 200))
  })
  return {
    ms: long + 260,
    front(m) {
      const beat = seed + Math.floor(m / 40),
        u = run(Math.min(m, long)),
        out = span(m, long, 260)
      const trail = Array.from({ length: 46 }, (_, i) => place(u - (i / 45) * 0.17))
      for (const [w, color, off] of [
        [30, '#8d0a06', 0],
        [20, s.primary, 4],
        [10, s.secondary, -3],
        [4, '#fff', 0],
      ] as const) {
        c.fillStyle = color
        c.fill(
          blade(
            trail.map(([x, y], i): XY => [x, y + off + (noise(i, beat) - 0.5) * 7]),
            (k) => w * (1 - k) * (1 - out),
          ),
        )
      }
      for (let i = 0; i < 5; i++) {
        const from = trail[i * 6]
        strike(
          c,
          from,
          [from[0] + (noise(i, beat) - 0.5) * 170, from[1] + (noise(i, beat + 1) - 0.5) * 140],
          9 * (1 - out),
          beat + i,
          ['#7a0503', s.secondary, '#fff'],
          5,
        )
      }
    },
  }
}
