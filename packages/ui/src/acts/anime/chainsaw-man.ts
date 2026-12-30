import { blade, ink, lerp, noise, poly } from '../../render/brush'
import { inkOf, kick, rest, span, type Act, type Piece } from '../stage'

/** Pull the cord. The bar goes straight down through the page. */
export const chainsawMan: Act = (a) => {
  const { s, front: c, hit, box, seed } = a,
    K = inkOf(s),
    start = 380,
    long = 1150,
    x = Math.max(box.x + 60, Math.min(box.x + box.w - 60, hit[0])),
    top = box.y - 60,
    low = box.y + box.h + 50
  const tip = (m: number) => lerp(top, low, span(m, start, long)),
    done = new Set<Piece>()
  a.cue('saw', 0.7, 0.5)
  a.at(170, () => a.cue('saw', 0.8, 0.6))
  a.at(start, () => a.cue('saw', 1.3, 1))
  a.at(start + 480, () => a.cue('saw', 1.3, 1.15))
  a.at(start + 860, () => a.cue('saw', 1.2, 1.3))
  a.at(start + long + 40, () => {
    a.shake(24)
    a.cue('boom', 0.9, 1.2)
    a.ghosts().forEach((q) => {
      q.to.x *= 2.3
      q.v.x += Math.sign(q.to.x) * 500
    })
  })
  a.at(start + long + 900, () => {
    a.pieces.forEach((p) => (p.to = rest()))
    a.ghosts().forEach((q) => {
      q.to = rest()
      q.k = 380
      q.c = 32
    })
  })
  a.at(start + long + 1200, () => {
    a.cue('clang', 0.7, 0.9)
    a.shake(8)
    done.forEach((p) => a.mend(p))
  })
  return {
    ms: start + long + 1240,
    say: start,
    step(m) {
      if (m < start || m > start + long) return
      a.shake(7)
      const y = tip(m)
      for (const p of a.pieces) {
        const touching = Math.abs(p.x - x) < p.w / 2 && y > p.y - p.h / 2
        if (touching && !done.has(p)) {
          if (y < p.y + p.h / 2) {
            // It fights the blade before it gives.
            p.p.x = (Math.random() - 0.5) * 11
            p.p.r = (Math.random() - 0.5) * 4
            continue
          }
          done.add(p)
          p.p = rest()
          a.cut(p, [x, p.y], Math.PI / 2)?.forEach((q, i) => {
            const way = i ? -1 : 1
            q.k = 110
            q.c = 9
            q.to.x = way * 17
            q.to.r = way * 5
            q.v.x = way * 520
          })
        } else if (!touching && !p.ghost && Math.abs(y - p.y) < 40) kick(p, 34, p.x > x ? 0 : Math.PI)
      }
    },
    front(m) {
      const y = tip(m),
        out = span(m, start + long, 240)
      if (out >= 1) return
      const jig = (Math.random() - 0.5) * 5
      c.save()
      c.translate(x + jig, y + out * 240)
      const wide = 25,
        tall = 330
      const bar = new Path2D()
      bar.roundRect(-wide, -tall, wide * 2, tall, [0, 0, wide, wide])
      // Teeth run down one side and up the other.
      const run = (m * 0.5) % 20
      for (const way of [1, -1])
        for (let i = -1; i < tall / 20; i++) {
          const ty = -tall + i * 20 + (way > 0 ? run : 20 - run)
          if (ty < -tall || ty > -wide * 0.7) continue
          ink(
            c,
            poly([
              [way * wide, ty - 8],
              [way * (wide + 13), ty + way * 6],
              [way * wide, ty + 9],
            ]),
            '#e9ebf5',
            K,
            1.8,
          )
        }
      ink(c, bar, '#c4c9da', K, 3.4)
      const plate = new Path2D()
      plate.roundRect(-wide + 9, -tall, wide * 2 - 18, tall - 13, [0, 0, 14, 14])
      ink(c, plate, s.primary, K, 1.8)
      c.fillStyle = s.secondary
      c.fillRect(-wide + 12, -tall, 7, tall - 24)
      c.restore()
      if (m > start && out <= 0)
        for (let i = 0; i < 20; i++) {
          const e = -Math.PI * (0.12 + noise(i, Math.floor(m / 45) + seed) * 0.76),
            d = 46 + noise(i, m) * 130
          c.fillStyle = i % 3 ? s.secondary : i % 2 ? s.primary : '#fff'
          c.fill(
            blade(
              [
                [x + Math.cos(e) * d * 0.35, y + Math.sin(e) * d * 0.35],
                [x + Math.cos(e) * d, y + Math.sin(e) * d],
              ],
              (u) => 7 * (1 - u) + 1,
            ),
          )
        }
    },
  }
}
