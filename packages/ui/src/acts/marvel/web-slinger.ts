import { lerp, noise, tau, type XY } from '../../render/brush'
import { byDistance, inkOf, kick, now, others, send, span, type Act, type Piece } from '../stage'

/** Webs land on every element, then one good yank. */
export const webSlinger: Act = (a) => {
  const { s, front: c, hit, seed } = a,
    K = inkOf(s),
    marks = byDistance(others(a)),
    gap = Math.min(70, 560 / marks.length),
    pull = 260 + marks.length * gap,
    let_go = pull + 620
  const stuck = new Set<Piece>()
  marks.forEach((p, i) =>
    a.at(140 + i * gap, () => {
      stuck.add(p)
      kick(p, 260)
      a.cue('whoosh', 0.55, 1.5 + noise(i, seed) * 0.7)
    }),
  )
  a.at(pull, () => {
    a.cue('whoosh', 1.2, 0.8)
    a.shake(9)
    marks.forEach((p) => {
      p.k = 260
      p.c = 17
      const keep = 0.34 + noise(p.i, seed) * 0.12
      send(p, lerp(hit[0], p.x, keep), lerp(hit[1], p.y, keep))
      p.to.r = (noise(p.i, seed + 1) - 0.5) * 50
      p.to.sx = p.to.sy = 0.82
    })
  })
  a.at(let_go, () => {
    stuck.clear()
    a.cue('boing', 0.9)
    a.shake(12)
    marks.forEach((p) => {
      p.k = 150
      p.c = 7
      p.to.x = p.to.y = p.to.r = 0
      p.to.sx = p.to.sy = 1
    })
  })
  const thread = (from: XY, to: XY, sag: number, w: number) => {
    const mid: XY = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + sag],
      path = new Path2D(`M${from}Q${mid} ${to}`)
    c.lineCap = 'round'
    c.strokeStyle = K
    c.lineWidth = w + 3
    c.stroke(path)
    c.strokeStyle = '#fff'
    c.lineWidth = w
    c.stroke(path)
  }
  return {
    ms: let_go + 200,
    say: pull,
    front(m) {
      marks.forEach((p, i) => {
        const when = 140 + i * gap - 80,
          k = span(m, when, 80)
        if (k <= 0 || m > let_go) return
        const [x, y] = now(p),
          slack = m < pull ? 26 * (1 - span(m, when, 260)) : 0
        thread(hit, [lerp(hit[0], x, k), lerp(hit[1], y, k)], slack, 3.4)
        if (!stuck.has(p)) return
        // A little web grips the element.
        const reach = Math.min(46, p.h * 0.6)
        for (let j = 0; j < 7; j++) {
          const e = (j / 7) * tau + noise(p.i, seed)
          const far = reach * (0.7 + noise(j, p.i) * 0.5)
          thread([x, y], [x + Math.cos(e) * far * 1.3, y + Math.sin(e) * far], 0, 1.8)
        }
        c.strokeStyle = '#fff'
        c.lineWidth = 2
        for (const q of [0.4, 0.75]) {
          c.beginPath()
          c.ellipse(x, y, reach * q * 1.2, reach * q, 0, 0, tau)
          c.stroke()
        }
      })
    },
  }
}
