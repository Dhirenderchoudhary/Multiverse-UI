import { blade, crescent, ink, lerp, noise, tau, type XY } from '../../render/brush'
import { inkOf, kick, type Act, type Piece } from '../stage'

/** A river threads through every element and carries it along. */
export const demonSlayer: Act = (a) => {
  const { s, front: c, hit, seed } = a,
    K = inkOf(s)
  // Row by row, turning back at the end of each, like water over a terrace.
  const rows = [...a.pieces].sort((p, q) => p.y - q.y),
    path: XY[] = [hit]
  const order: Piece[] = []
  while (rows.length) {
    const top = rows[0].y,
      row = rows.splice(0, rows.filter((p) => p.y < top + 46).length)
    row.sort((p, q) => (order.length % 2 ? q.x - p.x : p.x - q.x))
    order.push(...row)
  }
  order.forEach((p, i) => {
    const lean = i % 2 ? 1 : -1
    path.push(
      [p.x - p.w * 0.36, p.y + lean * (p.h * 0.5 + 16)],
      [p.x + p.w * 0.36, p.y - lean * (p.h * 0.5 + 16)],
    )
  })
  const at = (u: number): XY => {
    const n = path.length - 1,
      f = Math.min(n - 0.001, Math.max(0, u * n)),
      i = Math.floor(f),
      k = f - i
    const g = (j: number) => path[Math.max(0, Math.min(n, j))]
    return [0, 1].map((q) => {
      const [p0, p1, p2, p3] = [g(i - 1)[q], g(i)[q], g(i + 1)[q], g(i + 2)[q]]
      return (
        0.5 *
        (2 * p1 +
          (p2 - p0) * k +
          (2 * p0 - 5 * p1 + 4 * p2 - p3) * k * k +
          (3 * p1 - p0 - 3 * p2 + p3) * k ** 3)
      )
    }) as unknown as XY
  }
  const long = Math.min(2100, 700 + order.length * 130)
  a.cue('splash', 1.1, 0.7)
  order.forEach((p, i) =>
    a.at(((i * 2 + 1.5) / path.length) * long, () => {
      const lean = i % 2 ? 1 : -1
      p.k = 90
      p.c = 7
      kick(p, 760, (-lean * Math.PI) / 2, lean * 420)
      p.v.x += 300 * lean
      a.cue('splash', 0.4, 0.8 + noise(i, seed) * 0.7)
      if (i % 3 === 0) a.cue('slash', 0.5, 1.1)
    }),
  )
  return {
    ms: long + 520,
    front(m) {
      const head = m / long,
        tail = Math.max(0, head - 0.42),
        top = Math.min(1, head)
      if (tail >= 1) return
      const line = Array.from({ length: 80 }, (_, i) => at(lerp(tail, top, i / 79)))
      const w = (k: number) => 58 * Math.sin(Math.PI * Math.min(1, k * 0.86 + 0.02)) ** 0.7
      ink(c, blade(line, w), '#0a5aa8', K, 3.4)
      c.fillStyle = s.primary
      c.fill(blade(line, (k) => w(k) * 0.76))
      c.fillStyle = s.secondary
      c.fill(
        blade(
          line.map(([x, y], i): XY => [x + Math.sin(i * 0.5) * 4, y - w(i / 79) * 0.17]),
          (k) => w(k) * 0.3,
        ),
      )
      c.fillStyle = '#fff'
      c.fill(
        blade(
          line.map(([x, y], i): XY => [x, y + w(i / 79) * 0.24]),
          (k) => w(k) * 0.1,
        ),
      )
      // Foam curls off the leading edge.
      for (let i = 0; i < 13; i++) {
        const j = 79 - i * 5,
          [x, y] = line[Math.max(0, j)],
          q = (17 - i * 0.7) * (0.7 + noise(i, seed) * 0.5)
        const e = noise(i, seed + 1) * tau,
          d = w(j / 79) * 0.5
        c.save()
        c.translate(x + Math.cos(e) * d, y + Math.sin(e) * d)
        c.rotate(m * 0.008 + i)
        ink(c, crescent(q, q, 0, 4.6, q * 0.62, 0.6), '#fff', K, 1.8)
        c.restore()
      }
    },
  }
}
