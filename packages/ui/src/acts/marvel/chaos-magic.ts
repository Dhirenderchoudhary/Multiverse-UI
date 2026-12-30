import { crescent, ease, ink, noise, tau } from '../../render/brush'
import { fit, now, send, span, type Act } from '../stage'

/** Elements trade places in mid air while reality looks away. */
export const chaosMagic: Act = (a) => {
  const { s, front: c, seed, back, box } = a,
    marks = a.pieces
  const order = marks.map((_, i) => i).sort(() => Math.random() - 0.5),
    place = new Map(order.map((i, at) => [marks[i], at]))
  a.cue('portal', 1, 0.8)
  const shift = (by: number) => {
    a.cue('whoosh', 0.7, 0.7 + by * 0.2)
    for (const p of marks) {
      const next = marks[order[(place.get(p)! + by) % order.length]]
      p.k = 46
      p.c = 8.5
      send(p, fit(next.x, p, box), next.y)
      p.to.r = (noise(p.i, seed + by) - 0.5) * 36
      p.to.sx = p.to.sy = 0.9
      p.filter = `hue-rotate(${by * 70}deg)`
    }
  }
  marks.forEach((p) => {
    p.to.y = -20 - noise(p.i, seed) * 22
    p.to.r = (noise(p.i, seed) - 0.5) * 22
    p.k = 70
  })
  a.at(420, () => shift(1))
  a.at(1120, () => shift(2))
  a.at(1820, () => shift(3))
  a.at(2520, () => {
    a.flash()
    a.shake(12)
    a.cue('snap', 1)
    marks.forEach((p) => {
      p.k = 240
      p.c = 14
      p.to = { x: 0, y: 0, r: 0, sx: 1, sy: 1 }
      p.filter = ''
    })
  })
  return {
    ms: 2700,
    step(m) {
      for (const p of marks) if (m < 2520) p.p.y += Math.sin(m / 190 + p.i) * 0.7
    },
    back(m) {
      const open = ease(span(m, 0, 420)) * (1 - span(m, 2450, 200)),
        r = Math.min(box.w, box.h) * 0.52 * open
      if (r < 4) return
      back.translate(box.x + box.w / 2, box.y + box.h / 2)
      back.rotate(m * 0.0009)
      back.strokeStyle = s.primary
      back.lineWidth = 7
      back.beginPath()
      back.arc(0, 0, r, 0, tau)
      back.stroke()
      back.lineWidth = 3
      back.beginPath()
      back.arc(0, 0, r * 0.86, 0, tau)
      for (let i = 0; i <= 7; i++) {
        const e = ((i * 3) / 7) * tau
        if (i) back.lineTo(Math.cos(e) * r * 0.86, Math.sin(e) * r * 0.86)
        else back.moveTo(r * 0.86, 0)
      }
      back.stroke()
    },
    front(m) {
      const fade = 1 - span(m, 2450, 250)
      for (const p of marks) {
        const [x, y] = now(p)
        c.save()
        c.translate(x, y)
        for (let i = 0; i < 2; i++) {
          const e = m * 0.0062 + i * Math.PI + p.i
          ink(
            c,
            crescent(p.w * 0.5 + 12, p.h * 0.5 + 12, e, e + 1.25, 13 * fade),
            i === 1 ? s.secondary : s.primary,
            '#3d0014',
            1.6,
          )
        }
        c.restore()
      }
    },
  }
}
