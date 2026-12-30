import { crescent, ink, lerp, noise, poly, tau, type XY } from '../../render/brush'
import { inkOf, kick, others, send, span, type Act } from '../stage'

/** Takes the blow in, holds it, and gives it all back. */
export const vibranium: Act = (a) => {
  const { s, front: c, back, hit, seed, box } = a,
    far = Math.hypot(box.w, box.h) * 0.75
  a.cue('rise', 0.8, 0.9)
  for (const p of others(a)) {
    send(p, lerp(p.x, hit[0], 0.13), lerp(p.y, hit[1], 0.13))
    p.to.sx = p.to.sy = 0.9
    p.k = 60
    p.filter = 'saturate(.35) brightness(.86)'
  }
  a.at(960, () => {
    a.flash()
    a.stop(120)
    a.shake(26)
    a.cue('clang', 1.3, 0.6)
    a.cue('boom', 0.9)
  })
  for (const p of others(a))
    a.at(970 + p.d * 0.62, () => {
      p.filter = ''
      p.to = { x: 0, y: 0, r: 0, sx: 1, sy: 1 }
      p.k = 190
      p.c = 9
      kick(p, 1700, p.a, (noise(p.i, seed) - 0.5) * 300)
      p.v.sx = p.v.sy = 5
      a.cue('clang', 0.25, 1.2 + noise(p.i, seed))
    })
  const hex = (x: number, y: number, r: number) =>
    poly(
      Array.from({ length: 6 }, (_, i): XY => [
        x + Math.cos((i * tau) / 6) * r,
        y + Math.sin((i * tau) / 6) * r,
      ]),
    )
  return {
    ms: 1800,
    say: 960,
    back(m) {
      const load = span(m, 0, 950),
        wave = m > 960 ? span(m, 960, 760) * far : 0,
        size = 25
      let row = 0
      for (let x = box.x; x < box.x + box.w + size; x += size * 1.5, row++)
        for (let y = box.y + (row % 2) * size * 0.87; y < box.y + box.h + size; y += size * 1.73) {
          const d = Math.hypot(x - hit[0], y - hit[1])
          const lit = wave ? 1 - Math.abs(d - wave) / 130 : load * 1.1 - d / far
          if (lit <= 0.04) continue
          back.globalAlpha = Math.min(1, lit * 1.2)
          back.fillStyle = noise(row, y) > 0.6 ? s.secondary : s.primary
          back.fill(hex(x, y, size * 0.9 * Math.min(1, 0.4 + lit)))
        }
    },
    front(m) {
      c.translate(hit[0], hit[1])
      if (m < 960) {
        const k = span(m, 0, 950)
        for (let i = 0; i < 4; i++) {
          const r = (1 - ((m / 420 + i / 4) % 1)) * 210 + 40
          ink(c, crescent(r * 1.3, r, i * 1.6, i * 1.6 + 2, 9 * k), s.secondary, inkOf(s), 1.6)
        }
      } else {
        const k = span(m, 960, 760),
          r = k * far
        ink(c, crescent(r, r * 0.82, 0, tau * 0.999, 30 * (1 - k), 0.12), '#fff', s.primary, 5 * (1 - k))
      }
    },
  }
}
