import { GEMS } from '../../gems'
import { crescent, ease, glow, ink, krackle, lerp, tau } from '../../render/brush'
import { inkOf, others, span, type Act } from '../stage'

/** One of the six stones, cut like the ones in the gauntlet. */
function jewel(c: CanvasRenderingContext2D, i: number, color: string, line: string) {
  const { outline, top, facets } = GEMS[i]!
  c.scale(1.35, 1.35)
  ink(c, new Path2D(outline), color, line, 3)
  for (const { d, light } of facets) {
    c.fillStyle = light > 0 ? `rgb(255 255 255 / ${light * 0.62})` : `rgb(18 6 31 / ${-light * 0.5})`
    c.fill(new Path2D(d))
  }
  c.fillStyle = '#ffffff50'
  c.fill(new Path2D(top))
}

/** Half of everything, chosen at random. */
export const cosmicInfinity: Act = (a) => {
  const { s, front: c, back, hit, seed } = a
  const pool = others(a).sort(() => Math.random() - 0.5),
    lost = pool.slice(0, Math.max(1, Math.min(6, Math.ceil(pool.length / 2)))),
    stones = ['#a24bff', '#3f7bff', '#ff3f3f', '#ff9a1f', '#4be37a', '#ffd83a']
  a.cue('rise', 0.6, 0.8)
  a.pieces.forEach((p) => {
    p.to.sx = p.to.sy = 0.97
  })
  a.at(700, () => {
    a.flash()
    a.cue('snap', 1.7)
    a.stop(420)
  })
  a.at(760, () => {
    a.pieces.forEach((p) => (p.to.sx = p.to.sy = 1))
    a.cue('dust', 1.3)
    lost.forEach((p, i) => a.dust(p, i * 130))
  })
  a.at(3500, () => {
    a.cue('rise', 0.8, 1.5)
    a.undust()
  })
  a.at(4500, () => {
    a.cue('clang', 0.5, 1.3)
    lost.forEach((p) => {
      p.v.sx = p.v.sy = 2.4
    })
  })
  return {
    ms: 4700,
    say: 700,
    back() {
      back.translate(hit[0], hit[1])
      glow(back, 420, 300, s.primary, 0.35)
    },
    front(m) {
      c.translate(hit[0], hit[1])
      const open = ease(m / 420),
        shut = span(m, 700, 160),
        r = lerp(74, 8, shut) * open
      if (shut < 1)
        stones.forEach((color, i) => {
          const e = (i / 6) * tau + m * 0.004
          const x = Math.cos(e) * r * 1.35,
            y = Math.sin(e) * r
          c.save()
          c.translate(x, y)
          jewel(c, i, color, inkOf(s))
          c.restore()
        })
      const ring = span(m, 700, 520)
      if (ring > 0 && ring < 1) {
        const R = 60 + 720 * ease(ring)
        krackle(c, R, R * 0.7, 26, seed, inkOf(s), 1.6 * (1 - ring))
        krackle(c, R * 0.9, R * 0.62, 20, seed + 2, s.secondary, 1.1 * (1 - ring))
      }
      const rewind = span(m, 3500, 900)
      if (rewind > 0 && rewind < 1)
        for (let i = 0; i < 3; i++) {
          const R = (1 - rewind) * (260 + i * 90) + 40
          ink(
            c,
            crescent(R * 1.3, R, m * -0.009 + i * 2, m * -0.009 + i * 2 + 2.6, 15),
            stones[4],
            inkOf(s),
            2,
          )
        }
    },
  }
}
