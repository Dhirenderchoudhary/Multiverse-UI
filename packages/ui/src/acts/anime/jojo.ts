import { blade, blast, crescent, ease, ink, noise, sector, star, tau } from '../../render/brush'
import { fist } from '../../render/props'
import { byDistance, inkOf, inside, kick, now, others, rest, span, type Act, type Piece } from '../stage'

/** Time stops. He does not. */
export const jojo: Act = (a) => {
  const { s, front: c, box, hit, seed } = a,
    K = inkOf(s),
    stop = 260,
    go = 2700,
    reach = Math.hypot(box.w, box.h)
  const marks = byDistance(others(a)),
    frozen = new Set<Piece>()
  // Everything is thrown into the air first, so it has somewhere to hang.
  a.cue('whoosh', 0.8)
  marks.forEach((p) => kick(p, 520, p.a - 0.5, (noise(p.i, seed) - 0.5) * 500))
  marks.forEach((p) =>
    a.at(stop + (p.d / reach) * 340, () => {
      frozen.add(p)
      p.to = { ...p.p }
      p.v = { x: 0, y: 0, r: 0, sx: 0, sy: 0 }
      p.k = 800
      p.c = 60
      p.filter = 'invert(1) grayscale(.75) contrast(1.15)'
    }),
  )
  a.at(stop, () => {
    a.cue('boom', 1, 0.5)
    a.cue('snap', 1.2, 0.6)
  })
  for (let i = 0; i < 5; i++) a.at(760 + i * 380, () => a.cue('snap', 0.7, i % 2 ? 0.9 : 1.2))
  const blows = Array.from({ length: 46 }, (_, i) => ({
    when: 900 + i * 36,
    p: marks[Math.floor(noise(i, seed + 2) * marks.length)],
    ox: noise(i, seed + 3) - 0.5,
    oy: noise(i, seed + 4) - 0.5,
    aim: noise(i, seed + 5) * tau,
  })).filter(({ p }) => p)
  blows.forEach(({ when }, i) => {
    if (i % 3 === 0) a.at(when, () => a.cue('thud', 0.4, 1.3 + noise(i, seed) * 0.5))
  })
  a.at(go, () => {
    a.flash()
    a.stop(150)
    a.shake(34)
    a.cue('boom', 1.5)
    // Every blow of the last two seconds lands at once.
    for (const p of marks) {
      frozen.delete(p)
      p.filter = ''
      p.to = rest()
      p.k = 90
      p.c = 8
      const hits = blows.filter((b) => b.p === p).length
      kick(p, 700 + hits * 420, p.a, (noise(p.i, seed + 6) - 0.5) * (500 + hits * 260))
    }
  })
  return {
    ms: go + 520,
    say: stop,
    front(m) {
      const open = span(m, stop, 420),
        shut = span(m, go - 260, 260)
      c.save()
      c.translate(hit[0], hit[1])
      if (open > 0 && open < 1) {
        const r = 40 + ease(open) * reach
        for (const [k, tone] of [
          [1, s.primary],
          [0.86, s.secondary],
          [0.72, '#fff'],
        ] as const)
          ink(c, crescent(r * k, r * k, 0, tau * 0.999, 40 * (1 - open) + 4, 0.1), tone, K, 2.4)
      }
      const clock = ease((m - stop - 60) / 240) * (1 - shut)
      if (clock > 0.03) {
        // The hands do not move.
        const R = 148 * clock
        const rim = sector(R * 0.86, R, 0, tau - 0.001)
        ink(c, rim, s.secondary, K, 3)
        for (let i = 0; i < 12; i++) {
          const e = (i / 12) * tau
          ink(
            c,
            blade(
              [
                [Math.cos(e) * R * 0.68, Math.sin(e) * R * 0.68],
                [Math.cos(e) * R * 0.82, Math.sin(e) * R * 0.82],
              ],
              () => (i % 3 ? 4 : 9),
            ),
            i % 3 ? '#fff' : s.primary,
            K,
            1.8,
          )
        }
        for (const [e, long, w] of [
          [-1.1, 0.46, 13],
          [-2.35, 0.64, 9],
        ])
          ink(
            c,
            blade(
              [
                [0, 0],
                [Math.cos(e) * R * long * 0.6, Math.sin(e) * R * long * 0.6],
                [Math.cos(e) * R * long, Math.sin(e) * R * long],
              ],
              (u) => w * (1 - u * 0.75),
            ),
            '#fff',
            K,
            2,
          )
      }
      c.restore()
      for (const { when, p, ox, oy, aim } of blows) {
        const [px, py] = now(p),
          x = px + ox * p.w * 0.9,
          y = py + oy * p.h * 0.9
        if (m > when && m < go) {
          // Marks stay where they were made. They are waiting too.
          c.save()
          c.translate(x, y)
          ink(c, star(7, 17, 17, 0.42, when), '#fff', K, 1.8)
          c.restore()
        }
        if (!inside(m, when - 10, 130)) continue
        const k = span(m, when - 10, 130),
          d = 60 * (k < 0.5 ? 1 - k * 2 : (k - 0.5) * 2),
          tone = when % 72 ? '#ffd9a0' : '#d9b3ff'
        fist(c, x - Math.cos(aim) * (d + 26), y - Math.sin(aim) * (d + 26), 27, aim, tone, K, s.primary)
      }
      const bang = span(m, go - 10, 480)
      for (const p of marks.slice(0, 9)) {
        c.save()
        c.translate(p.x, p.y)
        blast(c, 170, 140, bang, seed + p.i, p.i % 2 ? s.primary : s.secondary, K, '#fff', 13)
        c.restore()
      }
    },
  }
}
