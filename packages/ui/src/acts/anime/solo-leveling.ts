import { blade, crescent, ease, ink, noise, tau } from '../../render/brush'
import { others, rest, span, type Act, type Piece } from '../stage'

/** Everything falls. Then its shadow stands up. */
export const soloLeveling: Act = (a) => {
  const { s, front: c, back, box, seed, hit } = a,
    marks = others(a),
    rise = 1250,
    wake = 2700
  const army: Piece[] = []
  marks.forEach((p, i) => {
    a.at(120 + i * 45, () => {
      p.k = 46
      p.c = 9
      p.to.y = 16
      p.to.r = (noise(i, seed) > 0.5 ? 1 : -1) * (9 + noise(i, seed + 1) * 13)
      p.filter = 'grayscale(1) brightness(.72)'
      a.cue('thud', 0.4, 0.6 + noise(i, seed) * 0.3)
    })
  })
  a.at(rise, () => {
    a.flash()
    a.shake(16)
    a.cue('boom', 1.1, 0.6)
    a.cue('portal', 1.3, 0.5)
    marks.slice(0, 12).forEach((p) => {
      const g = a.ghost(p)
      g.filter = `brightness(0) drop-shadow(0 0 1px ${s.secondary}) drop-shadow(0 0 9px ${s.primary})`
      g.opacity = 0.9
      g.k = 40
      g.c = 7
      g.p.y = 60
      g.p.sy = 0.2
      g.to = { x: 0, y: -30 - noise(p.i, seed) * 16, r: 0, sx: 1.05, sy: 1.05 }
      army.push(g)
    })
  })
  a.at(2150, () => {
    a.cue('thud', 1, 0.7)
    a.shake(9)
    army.forEach((g) => (g.v.y = 420))
  })
  a.at(wake, () => {
    a.cue('whoosh', 1, 0.7)
    army.forEach((g) => {
      g.to.y = 40
      g.to.sy = 0.1
      g.opacity = 0
    })
    marks.forEach((p) => {
      p.to = rest()
      p.filter = ''
      p.k = 200
      p.c = 11
      p.v.y = -420
    })
  })
  return {
    ms: wake + 260,
    say: rise,
    back(m) {
      const k = span(m, 700, 700) * (1 - span(m, wake, 240))
      if (k <= 0) return
      const shade = back.createLinearGradient(0, box.y, 0, box.y + box.h)
      shade.addColorStop(0, '#12062a00')
      shade.addColorStop(1, '#12062ae0')
      back.globalAlpha = k
      back.fillStyle = shade
      back.fillRect(box.x, box.y, box.w, box.h)
    },
    front(m) {
      const k = span(m, rise - 260, 500) * (1 - span(m, wake, 240)),
        beat = Math.floor(m / 62)
      if (k > 0)
        for (const p of marks)
          for (let i = 0; i < 5; i++) {
            const x = p.x + (i / 4 - 0.5) * p.w * 0.94,
              tall = (34 + noise(i + p.i, beat) * 54) * k
            ink(
              c,
              blade(
                [
                  [x, p.y + p.h / 2 + 10],
                  [x + (noise(i, beat) - 0.5) * 16, p.y + p.h / 2 - tall * 0.5],
                  [x + (noise(i, beat + 1) - 0.5) * 12, p.y + p.h / 2 - tall],
                ],
                (u) => 15 * (1 - u),
              ),
              i % 2 ? '#1a0b3a' : s.primary,
              i % 2 ? s.secondary : '#1a0b3a',
              1.4,
            )
          }
      c.translate(hit[0], hit[1])
      const ring = span(m, rise, 460)
      if (ring > 0 && ring < 1) {
        const r = 40 + 560 * ease(ring)
        ink(c, crescent(r, r * 0.5, 0, tau * 0.999, 30 * (1 - ring), 0.1), s.secondary, '#1a0b3a', 4)
      }
    },
  }
}
