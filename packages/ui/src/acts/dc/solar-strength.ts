import { blade, glow, ink, lerp, noise, star, type XY } from '../../render/brush'
import { kick, others, span, type Act } from '../stage'

/** Heat vision drags a molten line across the page. What it touches jumps and glows. */
export const solarStrength: Act = (a) => {
  const { s, front: c, back, hit, box, seed } = a,
    long = 950,
    start = 220
  const from: XY = [box.x - 20, box.y + box.h * 0.72],
    to: XY = [box.x + box.w + 20, box.y + box.h * 0.3]
  const spot = (u: number): XY => [lerp(from[0], to[0], u), lerp(from[1], to[1], u) + Math.sin(u * 9) * 16]
  a.cue('rise', 0.5, 2)
  a.at(start, () => a.cue('beam', 1.4, 0.6))
  a.at(start + 420, () => a.cue('beam', 1.2, 0.7))
  for (const p of others(a)) {
    const u = span(p.x, from[0], to[0] - from[0]),
      [, y] = spot(u),
      near = Math.abs(y - p.y) < p.h / 2 + 26
    a.at(start + u * long, () => {
      if (near) {
        p.filter = 'sepia(1) saturate(7) hue-rotate(-32deg) brightness(1.15)'
        kick(p, 900, y > p.y ? -Math.PI / 2 : Math.PI / 2, (noise(p.i, seed) - 0.5) * 420)
        a.cue('thud', 0.6, 1.1)
        a.shake(9)
      } else kick(p, 260, y > p.y ? -Math.PI / 2 : Math.PI / 2)
    })
    a.at(start + u * long + 520, () => (p.filter = ''))
  }
  return {
    ms: start + long + 700,
    back(m) {
      const u = span(m, start, long),
        cool = span(m, start + long, 700)
      if (u <= 0) return
      const line = Array.from({ length: 34 }, (_, i) => spot((i / 33) * u))
      const w = (k: number) => 15 * (1 - cool) * Math.sin(Math.PI * Math.min(1, k * 0.96 + 0.04)) ** 0.2
      ink(back, blade(line, w), '#5c1200', '#1a0500', 3)
      back.fillStyle = cool > 0.5 ? '#b8330a' : '#ffb02e'
      back.fill(blade(line, (k) => w(k) * 0.55 * (0.4 + k * 0.6)))
    },
    front(m) {
      const u = span(m, start, long)
      if (m < start) {
        c.translate(hit[0], hit[1])
        glow(c, 60 * span(m, 0, start), 34, s.secondary, 0.9)
        return
      }
      if (u >= 1) return
      const [x, y] = spot(u),
        jig = Math.sin(m) * 2
      for (const d of [-13, 13]) {
        const eye: XY[] = [
          [hit[0] + d, hit[1] - 4],
          [x + d * 0.3 + jig, y],
        ]
        ink(
          c,
          blade(eye, () => 12),
          s.secondary,
          '#6b0a00',
          1.6,
        )
        c.fillStyle = '#fff3c4'
        c.fill(blade(eye, () => 5))
      }
      c.translate(x, y)
      const r = 34 + noise(Math.floor(m / 30), seed) * 18
      ink(c, star(11, r, r, 0.45, seed + Math.floor(m / 40)), '#fff3c4', s.secondary, 4)
      for (let i = 0; i < 9; i++) {
        const e = -Math.PI * noise(i, Math.floor(m / 50) + seed),
          d = 30 + 60 * noise(i, m)
        c.fillStyle = '#ffd24a'
        c.fill(
          blade(
            [
              [Math.cos(e) * d * 0.5, Math.sin(e) * d * 0.5],
              [Math.cos(e) * d, Math.sin(e) * d],
            ],
            (k) => 5 * (1 - k),
          ),
        )
      }
    },
  }
}
