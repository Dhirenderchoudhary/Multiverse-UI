import { ink, noise, poly } from '../../render/brush'
import { fit, inkOf, now, send, type Act } from '../stage'

/** Every element is a card. They flip, get shuffled, and are dealt back wrong. */
export const chaosCarnival: Act = (a) => {
  const { s, front: c, seed, box } = a,
    marks = a.pieces,
    turned = new Set<number>()
  const deal = marks.map((_, i) => i).sort(() => Math.random() - 0.5)
  const flip = (from: number, face: boolean) =>
    marks.forEach((p, i) => {
      const when = from + i * 26
      a.at(when, () => {
        p.k = 420
        p.c = 30
        p.to.sx = 0.02
        a.cue('pop', 0.35, 1 + noise(i, seed))
      })
      a.at(when + 150, () => {
        if (face) turned.delete(p.i)
        else turned.add(p.i)
        p.opacity = face ? 1 : 0
        p.to.sx = 1
      })
    })
  a.cue('boing', 1)
  flip(60, false)
  const shuffle = (when: number, by: number) =>
    a.at(when, () => {
      a.cue('whoosh', 0.8, 1 + by * 0.3)
      marks.forEach((p, i) => {
        const to = marks[deal[(deal.indexOf(i) + by) % deal.length]]
        p.k = 120
        p.c = 15
        send(p, fit(to.x, p, box), to.y)
        p.v.r = (noise(i, seed + by) - 0.5) * 900
      })
    })
  shuffle(760, 1)
  shuffle(1120, 2)
  shuffle(1480, 3)
  flip(1900, true)
  a.at(2450, () => {
    a.shake(10)
    a.cue('boing', 0.8, 0.7)
    a.cue('boing', 0.8, 1.1)
    marks.forEach((p) => {
      p.v.r = (noise(p.i, seed) - 0.5) * 700
    })
  })
  return {
    ms: 2900,
    say: 2450,
    front() {
      for (const p of marks) {
        if (!turned.has(p.i)) continue
        const [x, y] = now(p),
          w = p.w / 2,
          h = p.h / 2
        c.save()
        c.translate(x, y)
        c.rotate((p.p.r * Math.PI) / 180)
        c.scale(p.p.sx, p.p.sy)
        const plate = new Path2D()
        plate.roundRect(-w, -h, w * 2, h * 2, Math.min(9, h * 0.4))
        ink(c, plate, '#fdfbff', inkOf(s), 1.5)
        c.clip(plate)
        const inner = new Path2D()
        inner.roundRect(-w + 5, -h + 5, w * 2 - 10, h * 2 - 10, 4)
        c.fillStyle = s.primary
        c.fill(inner)
        c.clip(inner)
        c.fillStyle = s.secondary
        for (let row = 0, py = -h; py < h + 12; py += 12, row++)
          for (let px = -w + (row % 2) * 10; px < w + 12; px += 20)
            c.fill(
              poly([
                [px, py - 7],
                [px + 6, py],
                [px, py + 7],
                [px - 6, py],
              ]),
            )
        c.restore()
      }
    },
  }
}
