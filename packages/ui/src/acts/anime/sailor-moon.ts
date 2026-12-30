import { blade, ease, glow, ink, lerp, noise, sector, tau, twinkle, type XY } from '../../render/brush'
import { heart, moon } from '../../render/props'
import { byDistance, inkOf, inside, now, rest, span, type Act } from '../stage'

/** Lifted on moonlight, dressed in ribbon, and set down exactly where it was. */
export const sailorMoon: Act = (a) => {
  const { s, front: c, back, box, seed } = a,
    K = inkOf(s),
    marks = byDistance(a.pieces),
    gap = Math.min(55, 420 / marks.length),
    down = 2350
  const turns = marks.map((p, i) => ({ p, when: 320 + i * gap }))
  a.cue('sparkle', 1, 0.8)
  a.cue('rise', 0.5, 1.2)
  for (const { p, when } of turns) {
    a.at(when, () => {
      p.k = 60
      p.c = 11
      p.to.y = -46 - noise(p.i, seed) * 34
      a.cue('sparkle', 0.3, 1 + noise(p.i, seed) * 0.6)
    })
    a.at(down + (when - 320) * 0.7, () => {
      p.to = rest()
      p.p.sx = 1
      p.v.sx = 1.4
      p.filter = ''
      p.k = 210
      p.c = 11
      a.cue('pop', 0.45, 1.3 + noise(p.i, seed) * 0.6)
    })
  }
  a.at(1500, () => {
    a.cue('whoosh', 1, 1.5)
    a.shake(5)
  })
  /** A tiara, thrown. */
  const disc = (m: number): XY => {
    const u = span(m, 1450, 850) * tau
    return [
      box.x + box.w * (0.5 - 0.46 * Math.cos(u)),
      box.y + box.h * (0.5 - 0.36 * Math.sin(u) + 0.1 * Math.sin(u * 2)),
    ]
  }
  return {
    ms: down + marks.length * gap * 0.7 + 420,
    say: 320,
    step(m) {
      for (const { p, when } of turns) {
        const k = span(m, when, 1500)
        if (k <= 0 || m > down) continue
        // Two and a half twirls, seen from the front.
        p.p.sx = p.to.sx = Math.cos(k * k * (3 - 2 * k) * tau * 2)
        p.v.sx = 0
        p.to.r = Math.sin(m / 260 + p.i) * 5
        p.filter = `brightness(${(1.1 + Math.abs(p.p.sx) * 0.12).toFixed(2)}) hue-rotate(${Math.round((k * 360 + p.i * 30) % 360)}deg)`
      }
    },
    back(m) {
      const k = ease(m / 700) * (1 - span(m, down + 100, 400))
      if (k < 0.03) return
      const q = Math.min(box.h * 0.46, 260) * k
      // Centred on the page, where the whole moon and its light fit.
      back.translate(box.x + box.w / 2, box.y + box.h / 2 + (1 - k) * 160)
      glow(back, box.w / 2, box.h / 2, '#ffb7de', 0.9 * k)
      back.rotate(-0.5 + m / 5200)
      ink(back, moon(q), s.secondary, K, 3)
      back.fillStyle = '#fff6c9'
      back.translate(-q * 0.05, 0)
      back.fill(moon(q * 0.87))
    },
    front(m) {
      for (const { p, when } of turns.slice(0, 12)) {
        const head = ease((m - when) / 520),
          tail = span(m, when + 900, 700)
        if (m < when || tail >= 0.98) continue
        const [x, y] = now(p),
          hw = Math.min(190, p.w / 2) + 26
        for (const strand of [0, Math.PI]) {
          let part: XY[] = []
          const lay = () => {
            if (part.length > 2)
              ink(
                c,
                blade(part, (u) => 12 * Math.sin(Math.PI * u) ** 0.4),
                strand ? '#fff' : s.primary,
                K,
                2,
              )
            part = []
          }
          for (let j = 0; j <= 34; j++) {
            const u = lerp(tail, head, j / 34),
              e = u * 11 + m / 210 + strand
            if (Math.cos(e) < 0) lay()
            else part.push([x + lerp(-hw, hw, u), y + Math.sin(e) * (p.h / 2 + 15)])
          }
          lay()
        }
      }
      if (inside(m, 1450, 850)) {
        for (let j = 9; j >= 0; j--) {
          const [x, y] = disc(m - j * 26)
          if (j) ink(c, twinkle(x, y, 26 - j * 2.2), j % 2 ? '#fff' : s.secondary, K, 1.6)
          else {
            c.save()
            c.translate(x, y)
            c.scale(1, 0.42)
            ink(c, sector(20, 40, 0, tau - 0.001), s.secondary, K, 3)
            c.restore()
          }
        }
      }
      const drift = span(m, 200, 300) * (1 - span(m, down + 300, 400))
      for (let i = 0; i < 38; i++) {
        const u = (noise(i, seed + 1) + m / 2900) % 1,
          q = (10 + noise(i, seed + 2) * 13) * Math.sin(Math.PI * u) * drift
        if (q < 2) continue
        const x = box.x + noise(i, seed + 3) * box.w + Math.sin(m / 420 + i) * 24,
          y = box.y + box.h - u * box.h
        ink(
          c,
          i % 3 ? twinkle(x, y, q * 1.5) : heart(x, y, q),
          i % 3 ? (i % 2 ? '#fff' : s.secondary) : i % 2 ? s.primary : '#ff9ccd',
          K,
          2,
        )
      }
    },
  }
}
