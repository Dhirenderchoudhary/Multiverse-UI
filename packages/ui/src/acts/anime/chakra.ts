import { ease, noise, puff, tau } from '../../render/brush'
import { inkOf, kick, now, others, span, type Act, type Piece } from '../stage'

/** Shadow clones. The button you pressed is suddenly everywhere. */
export const chakra: Act = (a) => {
  const { s, front: c, box, seed } = a,
    real = a.hero ?? a.pieces[0]
  const clones: { p: Piece; when: number; out: number }[] = []
  a.cue('pop', 1, 0.7)
  for (let i = 0; i < 9; i++)
    a.at(180 + i * 75, () => {
      const p = a.ghost(real)
      // Spread over a loose grid so the clones cover the scene.
      const col = i % 3,
        row = Math.floor(i / 3)
      const x = box.x + ((col + 0.5 + (noise(i, seed) - 0.5) * 0.6) / 3) * box.w,
        y = box.y + ((row + 0.5 + (noise(i, seed + 1) - 0.5) * 0.6) / 3) * box.h
      p.el.style.zIndex = '4'
      p.k = 190
      p.c = 14
      p.p.x = p.to.x = x - p.x
      p.p.y = p.to.y = y - p.y
      p.to.r = (noise(i, seed + 2) - 0.5) * 34
      p.p.sx = p.p.sy = 0.2
      clones.push({ p, when: 180 + i * 75, out: 1700 + i * 62 })
      a.cue('pop', 0.7, 0.8 + noise(i, seed) * 0.8)
      others(a).forEach((q) => {
        const d = Math.hypot(q.x - x, q.y - y)
        if (d < 190) kick(q, 340, Math.atan2(q.y - y, q.x - x), 90)
      })
    })
  for (const when of [1080, 1300])
    a.at(when, () => {
      a.cue('thud', 0.8, 1.2)
      a.shake(9)
      for (const { p } of clones) {
        p.v.sy = -7
        p.v.sx = 4
        p.v.y = -330
      }
    })
  for (let i = 0; i < 9; i++)
    a.at(1700 + i * 62, () => {
      if (clones[i]) clones[i].p.opacity = 0
      a.cue('pop', 0.45, 1.3 + i * 0.06)
    })
  return {
    ms: 2700,
    front(m) {
      const cloud = (x: number, y: number, k: number, i: number) => {
        if (k <= 0 || k >= 1) return
        for (let j = 0; j < 5; j++) {
          const e = (j / 5) * tau + i,
            d = 26 + 46 * ease(k)
          puff(
            c,
            x + Math.cos(e) * d * 1.3,
            y + Math.sin(e) * d * 0.8 - k * 26,
            30 * (1 - k ** 2) * (0.7 + noise(j, i) * 0.5),
            '#fff',
            '#cfdcff',
            inkOf(s),
            j + i,
          )
        }
      }
      clones.forEach(({ p, when, out }, i) => {
        const [x, y] = now(p)
        cloud(x, y, span(m, when, 430), i)
        cloud(x, y, span(m, out, 480), i + 9)
      })
    },
  }
}
