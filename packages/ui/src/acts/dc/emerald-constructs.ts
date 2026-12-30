import { ease, noise, poly, type XY } from '../../render/brush'
import { byDistance, now, rest, span, type Act } from '../stage'

/** Hard light builds a cage around every element, hoists it, then switches off. */
export const emeraldConstructs: Act = (a) => {
  const { s, front: c, back, hit, seed, box } = a,
    marks = byDistance(a.pieces),
    gap = Math.min(70, 520 / marks.length),
    drop = 1750
  marks.forEach((p, i) =>
    a.at(200 + i * gap, () => {
      a.cue('clang', 0.32, 1.1 + i * 0.05)
      p.k = 90
      p.c = 11
      p.to.y = -34 - noise(i, seed) * 30
      p.to.sx = p.to.sy = 1.05
      p.to.r = (noise(i, seed) - 0.5) * 7
    }),
  )
  a.at(drop, () => {
    a.cue('thud', 1.2, 0.8)
    a.shake(18)
    marks.forEach((p) => {
      p.to = rest()
      p.k = 420
      p.c = 17
      p.v.y = 900
    })
  })
  return {
    ms: drop + 260,
    back(m) {
      const k = ease(span(m, 0, 400)) * (1 - span(m, drop, 200))
      back.strokeStyle = s.secondary
      back.globalAlpha = 0.34 * k
      back.lineWidth = 1
      back.beginPath()
      for (let x = box.x + ((hit[0] - box.x) % 34); x < box.x + box.w; x += 34) {
        back.moveTo(x, box.y + box.h * (1 - k))
        back.lineTo(x, box.y + box.h)
      }
      for (let y = box.y + ((hit[1] - box.y) % 34); y < box.y + box.h; y += 34) {
        back.moveTo(box.x, y)
        back.lineTo(box.x + box.w * k, y)
      }
      back.stroke()
    },
    front(m) {
      const out = span(m, drop, 240)
      marks.forEach((p, i) => {
        const k = ease(span(m, 60 + i * gap, 320))
        if (k <= 0 || out >= 1) return
        const [x, y] = now(p),
          w = p.w / 2 + 12,
          h = p.h / 2 + 12,
          deep = 11
        const near: XY[] = [
            [x - w, y - h],
            [x + w, y - h],
            [x + w, y + h],
            [x - w, y + h],
          ],
          far = near.map(([px, py]): XY => [px + deep, py - deep])
        c.globalAlpha = 1 - out
        // Hard light: two lit faces and a bright front edge.
        c.fillStyle = '#0b7a45'
        c.fill(poly([near[0], near[1], far[1], far[0]]))
        c.fillStyle = '#075a34'
        c.fill(poly([near[1], near[2], far[2], far[1]]))
        c.fillStyle = s.secondary + '2e'
        c.fill(poly(near))
        const long = 4 * (w + h)
        c.setLineDash([long * k, long])
        for (const [wide, color] of [
          [6, '#0b7a45'],
          [2.4, '#d5ffe9'],
        ] as const) {
          c.lineWidth = wide
          c.strokeStyle = color
          c.stroke(poly(near))
        }
        c.setLineDash([])
      })
    },
  }
}
