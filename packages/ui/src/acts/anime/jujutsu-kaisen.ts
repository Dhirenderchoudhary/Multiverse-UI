import { blast, crescent, ease, glow, ink, lerp, noise, star, strike, tau, type XY } from '../../render/brush'
import { inkOf, kick, others, rest, send, span, type Act } from '../stage'

/** Blue pulls everything into one point. Red sends it back. */
export const jujutsuKaisen: Act = (a) => {
  const { s, front: c, back, hit, seed, box } = a,
    turn = 1250,
    marks = others(a)
  const mid: XY = [lerp(hit[0], box.x + box.w / 2, 0.55), lerp(hit[1], box.y + box.h / 2, 0.55)]
  a.cue('rise', 1.2, 0.55)
  marks.forEach((p) => {
    p.k = 22
    p.c = 3.6
    p.v.x = -Math.sin(p.a) * 500
    p.v.y = Math.cos(p.a) * 500
  })
  a.at(turn, () => {
    a.flash()
    a.stop(230)
  })
  a.at(turn + 20, () => {
    a.shake(40)
    a.cue('boom', 1.7, 0.9)
    a.cue('zap', 0.8)
    marks.forEach((p) => {
      const e = Math.atan2(p.y - mid[1], p.x - mid[0])
      p.to = rest()
      p.to.x = Math.cos(e) * 90
      p.to.y = Math.sin(e) * 70
      p.k = 90
      p.c = 9
      kick(p, 2300, e, (noise(p.i, seed) - 0.5) * 900)
    })
  })
  a.at(turn + 520, () => marks.forEach((p) => (p.to = rest())))
  return {
    ms: turn + 760,
    say: turn,
    step(m) {
      if (m >= turn) return
      const k = span(m, 0, turn) ** 1.7
      for (const p of marks) {
        send(p, lerp(p.x, mid[0], k * 1.02), lerp(p.y, mid[1], k * 1.02))
        p.k = 24 + k * 260
        p.to.r = k * (noise(p.i, seed) > 0.5 ? 240 : -240)
        p.to.sx = p.to.sy = 1 - k * 0.72
      }
      a.shake(k * 5)
    },
    back(m) {
      const k = span(m, 0, turn)
      if (m > turn) return
      back.translate(mid[0], mid[1])
      for (let i = 0; i < 3; i++) {
        const r = (1.25 - ((m / 640 + i / 3) % 1)) * 330
        ink(
          back,
          crescent(r * 1.3, r, m * 0.004 + i * 2, m * 0.004 + i * 2 + 3.6, 13 * k),
          '#5b8bff',
          inkOf(s),
          1.4,
        )
      }
    },
    front(m) {
      c.translate(mid[0], mid[1])
      if (m < turn) {
        const k = span(m, 0, turn),
          r = 12 + 44 * k
        glow(c, r * 4, r * 4, '#2f6bff', 0.75 * k)
        ink(c, star(22, r, r, 0.92, seed + Math.floor(m / 62)), '#0b1240', '#8fb4ff', 4)
        c.fillStyle = '#fff'
        c.beginPath()
        c.arc(-r * 0.25, -r * 0.3, r * 0.2, 0, tau)
        c.fill()
      } else {
        const k = span(m, turn, 620),
          r = 70 + 560 * ease(k)
        if (k >= 1) return
        blast(c, 760, 560, k, seed, s.primary, inkOf(s), '#efe4ff', 24)
        blast(c, 520, 380, k, seed + 2, '#ff2f5e', inkOf(s), '#2f6bff', 14)
        for (let i = 0; i < 6; i++) {
          const e = (i / 6) * tau + seed
          strike(
            c,
            [Math.cos(e) * r * 0.5, Math.sin(e) * r * 0.4],
            [Math.cos(e) * r * 1.3, Math.sin(e) * r],
            20 * (1 - k),
            seed + i + Math.floor(m / 62),
            ['#12051f', s.secondary, '#fff'],
            6,
          )
        }
      }
    },
  }
}
