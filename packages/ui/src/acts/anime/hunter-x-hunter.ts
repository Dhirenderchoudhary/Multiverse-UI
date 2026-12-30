import { blade, ink, lerp, noise, star, tau, type XY } from '../../render/brush'
import { byDistance, kick, now, others, rest, span, type Act, type Piece } from '../stage'

/** Elastic gum joins the page to the cursor. Move, and it all comes with you. */
export const hunterXHunter: Act = (a) => {
  const { s, front: c, pointer, seed, hit } = a,
    marks = others(a),
    free = 3800
  const stuck = new Set<Piece>()
  byDistance(marks).forEach((p, i) =>
    a.at(80 + i * 42, () => {
      stuck.add(p)
      a.cue('pop', 0.5, 0.6 + noise(i, seed) * 0.7)
      kick(p, 200)
    }),
  )
  a.at(free, () => {
    stuck.clear()
    a.cue('boing', 1.2, 1)
    a.cue('snap', 0.8)
    a.shake(14)
    marks.forEach((p) => {
      p.to = rest()
      p.k = 170
      p.c = 6
    })
  })
  return {
    ms: free + 260,
    step(m) {
      if (m >= free) return
      const grip = span(m, 200, 700)
      for (const p of stuck) {
        p.k = 52
        p.c = 5
        const pull = (0.2 + noise(p.i, seed) * 0.16) * grip
        p.to.x = (pointer.x - p.x) * pull + (pointer.x - hit[0]) * 0.34 * grip
        p.to.y = (pointer.y - p.y) * pull + (pointer.y - hit[1]) * 0.34 * grip
        p.to.r = Math.max(-26, Math.min(26, p.v.x * 0.03))
      }
    },
    front(m) {
      const beat = Math.floor(m / 62)
      for (const p of stuck) {
        const [x, y] = now(p),
          d = Math.hypot(x - pointer.x, y - pointer.y),
          thin = Math.max(5, 25 - d * 0.034)
        const sag = Math.sin(m / 120 + p.i) * 13
        const line = Array.from({ length: 12 }, (_, i): XY => {
          const u = i / 11
          return [lerp(pointer.x, x, u), lerp(pointer.y, y, u) + Math.sin(u * Math.PI) * sag]
        })
        ink(
          c,
          blade(line, (u) => thin * (0.34 + 1.6 * (u - 0.5) ** 2)),
          '#ff5fc4',
          s.primary,
          2,
        )
        c.fillStyle = '#ffd7f1'
        c.fill(
          blade(
            line.map(([px, py]): XY => [px - 1.5, py - 2]),
            (u) => thin * 0.12 * (1 + u),
          ),
        )
        c.save()
        c.translate(x, y)
        ink(c, star(9, 21, 15, 0.7, p.i), '#ff5fc4', s.primary, 2)
        c.restore()
      }
      if (stuck.size) {
        c.translate(pointer.x, pointer.y)
        ink(c, star(12, 25, 25, 0.8, seed + (beat % 3)), '#ff5fc4', s.primary, 2.6)
        c.fillStyle = '#ffd7f1'
        c.beginPath()
        c.ellipse(-7, -8, 6, 4, -0.6, 0, tau)
        c.fill()
      }
    },
  }
}
