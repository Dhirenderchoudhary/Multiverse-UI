import { blade, blast, ease, ink, lerp, noise, type XY } from '../../render/brush'
import { inkOf, kick, rest, span, type Act } from '../stage'

/** Three swipes. The first one opens the page, the other two make sure. */
export const adamantiumClaws: Act = (a) => {
  const { s, front: c, hit, box, seed } = a,
    K = inkOf(s),
    far = Math.hypot(box.w, box.h) * 0.62
  const swipes = [
    { when: 260, angle: -0.55 },
    { when: 640, angle: 0.5 },
    { when: 1000, angle: -0.95 },
  ]
  const shut = 1750
  swipes.forEach(({ when, angle }, i) =>
    a.at(when, () => {
      const nx = -Math.sin(angle),
        ny = Math.cos(angle)
      a.cue('slash', 1.1, 1 + i * 0.12)
      a.shake(i > 1 ? 22 : 12)
      if (i > 1) {
        a.flash()
        a.stop(80)
      }
      for (const p of a.pieces) {
        const way = (p.x - hit[0]) * nx + (p.y - hit[1]) * ny > 0 ? 1 : -1,
          halves = i ? undefined : a.cut(p, hit, angle)
        if (halves)
          halves.forEach((q, j) => {
            q.k = 170
            q.c = 17
            q.to.x = nx * 26 * (j ? 1 : -1) + Math.cos(angle) * 14 * (j ? 1 : -1)
            q.to.y = ny * 26 * (j ? 1 : -1) + Math.sin(angle) * 14 * (j ? 1 : -1)
            q.to.r = j ? 3 : -3
          })
        else kick(p, 620, Math.atan2(ny * way, nx * way), (noise(p.i, seed + i) - 0.5) * 500)
      }
      if (i) a.ghosts().forEach((q) => kick(q, 420, angle, (noise(q.i, seed + i) - 0.5) * 300))
    }),
  )
  a.at(shut, () => {
    a.cue('clang', 0.7, 1.4)
    a.ghosts().forEach((q) => {
      q.to = rest()
      q.k = 420
      q.c = 32
    })
  })
  a.at(shut + 300, () => a.pieces.forEach(a.mend))
  return {
    ms: shut + 340,
    say: 260,
    front(m) {
      c.translate(hit[0], hit[1])
      for (const { when, angle } of swipes) {
        const head = ease((m - when + 60) / 150),
          heal = span(m, when + 330, 420) ** 1.4
        if (m < when - 60 || heal >= 1) continue
        c.save()
        c.rotate(angle)
        for (let j = -1; j < 2; j++) {
          const long = far * (1 - Math.abs(j) * 0.12)
          const cut = Array.from({ length: 21 }, (_, i): XY => {
            const u = lerp(heal * 0.4, head, i / 20)
            return [
              lerp(-long, long, u),
              j * 54 - Math.sin(u * Math.PI) * 26 + (noise(i, seed + j) - 0.5) * 5,
            ]
          })
          const wide = (k: number) => (u: number) => k * Math.sin(Math.PI * u) ** 0.7 * (1 - heal)
          // Torn paper: a pale edge, then nothing behind it.
          ink(c, blade(cut, wide(34)), '#fffdf4', K, 2.6)
          c.fillStyle = j ? s.primary : s.secondary
          c.fill(blade(cut, wide(23)))
          c.fillStyle = K
          c.fill(blade(cut, wide(15)))
        }
        if (head < 1) {
          c.translate(lerp(-far, far, head), 0)
          blast(c, 130, 150, 0.2, seed, '#fff', K, s.secondary, 13)
        }
        c.restore()
      }
    },
  }
}
