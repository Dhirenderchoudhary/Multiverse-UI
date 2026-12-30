import { blade, crescent, ease, glow, ink, noise, star, tau } from '../../render/brush'
import { arrow } from '../../render/props'
import { byDistance, inkOf, kick, now, others, rest, span, type Act } from '../stage'

/** Every element gets its own arrow. The last arrow blinks. */
export const emeraldArcher: Act = (a) => {
  const { s, front: c, hit, seed } = a,
    K = inkOf(s),
    marks = byDistance(others(a)),
    gap = Math.min(110, 1200 / marks.length),
    last = 420 + marks.length * gap + 200,
    bang = last + 640
  const shots = marks.map((p, i) => ({
    p,
    when: 380 + i * gap,
    // From up in the dark on the left, with a little spread.
    aim: 0.5 + (noise(i, seed) - 0.5) * 0.3,
    ox: (noise(i, seed + 1) - 0.5) * p.w * 0.72,
    oy: -p.h * 0.28,
  }))
  a.cue('rise', 0.4, 0.7)
  for (const { p, when, aim, ox } of shots)
    a.at(when, () => {
      // It hangs from the arrow by one corner now.
      p.k = 120
      p.c = 5
      p.to.r = Math.max(-13, Math.min(13, (-ox / p.w) * 34))
      p.to.y = 7
      kick(p, 460, aim, ox > 0 ? -180 : 180)
      a.cue('thud', 0.7, 1.5 + noise(p.i, seed) * 0.5)
      a.shake(4)
    })
  a.at(last, () => {
    a.cue('thud', 1, 1.2)
    a.shake(9)
  })
  for (const wait of [120, 280, 400, 480, 540, 590]) a.at(last + wait, () => a.cue('pop', 0.6, 1.8))
  a.at(bang, () => {
    a.flash()
    a.stop(80)
    a.shake(26)
    a.cue('boom', 1.3)
    for (const p of a.pieces) {
      p.to = rest()
      p.k = 170
      p.c = 12
      kick(p, p === a.hero ? 300 : 1200, p.a, (noise(p.i, seed + 3) - 0.5) * 700)
    }
  })
  return {
    ms: bang + 480,
    say: bang,
    front(m) {
      const fly = (
        x: number,
        y: number,
        when: number,
        aim: number,
        turn: number,
        long: number,
        tone: string,
      ) => {
        const k = span(m, when - 130, 130)
        if (k <= 0 || m > bang) return
        const away = (1 - k) * 1100,
          since = Math.max(0, m - when),
          shiver = Math.sin(since / 9) * 0.13 * Math.exp(-since / 90)
        const ax = x - Math.cos(aim) * away,
          ay = y - Math.sin(aim) * away
        if (k < 1)
          ink(
            c,
            blade(
              [
                [ax - Math.cos(aim) * 340, ay - Math.sin(aim) * 340],
                [ax, ay],
              ],
              (u) => 13 * u,
            ),
            s.secondary,
            K,
            1.4,
          )
        arrow(c, ax, ay, aim + turn + shiver, long, tone, K, 1.15)
      }
      for (const { p, when, aim, ox, oy } of shots) {
        const [x, y] = now(p),
          r = (p.p.r * Math.PI) / 180
        fly(
          x + ox * Math.cos(r) - oy * Math.sin(r) + 7,
          y + ox * Math.sin(r) + oy * Math.cos(r) + 5,
          when,
          aim,
          r * 0.4,
          94,
          p.i % 3 ? s.primary : s.secondary,
        )
      }
      fly(hit[0], hit[1], last, 0.5, 0, 128, s.secondary)
      const since = m - last
      if (since > 0 && m < bang) {
        const on = [120, 280, 400, 480, 540, 590].some((at) => since > at && since < at + 60)
        c.save()
        c.translate(hit[0] - 40, hit[1] - 22)
        if (on) glow(c, 90, 90, '#ff3b2f', 0.9)
        c.fillStyle = on ? '#ff5b46' : '#5a1510'
        c.beginPath()
        c.arc(0, 0, 7, 0, tau)
        c.fill()
        c.restore()
      }
      const k = span(m, bang, 440)
      if (k <= 0 || k >= 1) return
      c.translate(hit[0], hit[1])
      glow(c, 520, 360, s.secondary, 1 - k)
      ink(c, star(20, 80 + 520 * ease(k), 60 + 380 * ease(k), 0.66, seed, ease(k) * 0.72), s.primary, K, 3)
      const ring = 90 + 620 * ease(k)
      ink(c, crescent(ring, ring * 0.66, 0, tau * 0.999, 30 * (1 - k), 0.1), s.secondary, K, 2)
    },
  }
}
