import { blast, ink, noise, tau, type XY } from '../../render/brush'
import { byDistance, inkOf, inside, kick, others, rest, send, span, type Act } from '../stage'

/** Everything goes down to ant size and gets in line. One of them comes back wrong. */
export const quantumShrink: Act = (a) => {
  const { s, front: c, hit, box, seed } = a,
    K = inkOf(s),
    line = byDistance(a.pieces),
    giant = [...others(a)].sort((p, q) => Math.abs(p.w - 190) - Math.abs(q.w - 190))[0] ?? a.pieces[0]
  const grow = 2350,
    done = grow + 720,
    rx = Math.min(330, box.w * 0.34),
    ry = Math.min(150, box.h * 0.3)
  const cx = Math.max(box.x + rx + 40, Math.min(box.x + box.w - rx - 40, hit[0])),
    cy = Math.max(box.y + ry + 40, Math.min(box.y + box.h - ry - 40, hit[1]))
  const track = (k: number): XY => {
    const e = k * tau
    return [
      cx + Math.cos(e) * rx * (1 + Math.sin(e * 3) * 0.14),
      cy + Math.sin(e) * ry * (1 + Math.cos(e * 2) * 0.2),
    ]
  }
  a.cue('boing', 0.9, 0.6)
  line.forEach((p, i) =>
    a.at(60 + i * 26, () => {
      p.k = 120
      p.c = 15
      p.to.sx = p.to.sy = Math.max(0.07, Math.min(0.4, 52 / p.w))
      a.cue('pop', 0.4, 1.9 - i * 0.03)
    }),
  )
  a.at(grow, () => {
    a.cue('boom', 1.2, 0.8)
    a.cue('boing', 1, 0.5)
    a.shake(24)
    a.flash()
    giant.k = 200
    giant.c = 11
    giant.to.sx = giant.to.sy = Math.min(4.5, Math.max(1.6, 620 / giant.w))
    giant.to.r = -5
    giant.el.style.zIndex = '9'
    send(giant, cx, cy)
    for (const p of line) if (p !== giant) kick(p, 900, Math.atan2(p.y + p.p.y - cy, p.x + p.p.x - cx), 300)
  })
  a.at(done, () => {
    a.cue('boing', 0.9)
    for (const p of line) {
      p.to = rest()
      p.k = 190
      p.c = 11
    }
  })
  return {
    ms: done + 200,
    say: grow,
    step(m) {
      if (m < 480 || m > grow) return
      line.forEach((p, i) => {
        send(p, ...track(i / line.length + (m - 480) * 0.00016))
        // They waddle.
        p.to.r = Math.sin(m / 55 + i * 2) * 13
      })
    },
    front(m) {
      // The room falls away around them.
      const zoom = span(m, 0, 700)
      if (zoom < 1)
        for (let i = 0; i < 7; i++) {
          const d = 1 - ((i / 7 + zoom * 1.6) % 1),
            fat = 20 * d * (1 - zoom)
          if (fat < 1.4) continue
          const frame = new Path2D(),
            gw = 60 + d * box.w * 0.6,
            gh = 40 + d * box.h * 0.6
          frame.roundRect(hit[0] - gw, hit[1] - gh, gw * 2, gh * 2, 24)
          frame.roundRect(hit[0] - gw + fat, hit[1] - gh + fat, (gw - fat) * 2, (gh - fat) * 2, 18)
          ink(c, frame, [s.primary, '#fff', s.secondary][i % 3], K, 2)
        }
      if (inside(m, 480, grow - 480)) {
        // Crumbs, so they have a reason to walk.
        c.fillStyle = K
        for (let i = 0; i < 48; i++) {
          const [x, y] = track(i / 48)
          c.fillRect(x + (noise(i, seed) - 0.5) * 16, y + 18 + (noise(i, seed + 1) - 0.5) * 8, 3, 3)
        }
      }
      c.translate(cx, cy)
      blast(c, 620, 430, span(m, grow - 10, 460), seed, s.secondary, K, '#fff', 22)
    },
  }
}
