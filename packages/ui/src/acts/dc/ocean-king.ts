import { blade, ink, noise, poly, tau, type XY } from '../../render/brush'
import { inkOf, rest, smooth, span, type Act } from '../stage'

/** The page floods. Elements float, bob and drift until the water drains. */
export const oceanKing: Act = (a) => {
  const { s, front: c, back, box, seed, pointer } = a,
    full = 3300,
    over = 50
  let level = box.y + box.h + 30
  const surface = (x: number, m: number) =>
    level +
    Math.sin(x * 0.011 + m * 0.0042) * 11 +
    Math.sin(x * 0.027 - m * 0.0061 + seed) * 5 -
    26 * Math.exp(-(((x - pointer.x) / 70) ** 2)) * (Math.abs(pointer.y - level) < 130 ? 1 : 0)
  a.cue('splash', 1.4, 0.5)
  a.at(500, () => a.cue('splash', 0.9, 0.7))
  a.at(1600, () => a.cue('splash', 0.5, 0.9))
  a.at(full, () => {
    a.cue('splash', 1, 0.6)
    a.cue('whoosh', 0.7, 0.5)
  })
  const wet = new Set<number>()
  const body = (m: number, down: number) => {
    const top: XY[] = Array.from({ length: 50 }, (_, i) => {
      const x = box.x - over + (i / 49) * (box.w + over * 2)
      return [x, surface(x, m + down * 30) + down]
    })
    return poly([...top, [box.x + box.w + over, box.y + box.h + 30], [box.x - over, box.y + box.h + 30]])
  }
  return {
    ms: full + 850,
    say: 500,
    step(m) {
      const rise = smooth(span(m, 0, 1300)) * (1 - span(m, full, 800) ** 1.6)
      level = box.y + box.h + 34 - rise * (box.h * 0.74 + 34)
      for (const p of a.pieces) {
        const y = surface(p.x, m),
          deep = p.y + p.h * 0.2 - y
        if (deep <= 0) {
          p.to = rest()
          continue
        }
        if (!wet.has(p.i)) {
          wet.add(p.i)
          p.v.r = (noise(p.i, seed) - 0.5) * 260
          a.cue('pop', 0.4, 0.5 + noise(p.i, seed))
        }
        p.k = 26
        p.c = 4.4
        const slope = (surface(p.x + 26, m) - surface(p.x - 26, m)) / 52
        p.to.y = -Math.min(deep * 0.72, box.h * 0.5) + Math.sin(m / 330 + p.i * 1.7) * 9
        p.to.x = Math.sin(m / 720 + p.i * 2.3) * 26
        p.to.r = slope * 52 + Math.sin(m / 470 + p.i) * 7
      }
    },
    back(m) {
      back.globalAlpha = 0.9
      back.fillStyle = '#04506e'
      back.fill(body(m, -9))
    },
    front(m) {
      const wave = body(m, 0)
      c.globalAlpha = 0.5
      c.fillStyle = s.primary
      c.fill(wave)
      c.save()
      c.clip(wave)
      c.globalAlpha = 0.42
      c.strokeStyle = '#e8ffff'
      c.lineWidth = 3
      for (let i = 0; i < 16; i++) {
        const x = box.x + noise(i, seed) * box.w,
          y = box.y + box.h - (((m * (0.07 + noise(i, seed + 1) * 0.1) + i * 90) % (box.h + 60)) - 20)
        c.beginPath()
        c.arc(x + Math.sin(m / 210 + i) * 8, y, 3 + noise(i, seed + 2) * 8, 0, tau)
        c.stroke()
      }
      c.restore()
      c.globalAlpha = 1
      const crest = Array.from({ length: 60 }, (_, i): XY => {
        const x = box.x - over + (i / 59) * (box.w + over * 2)
        return [x, surface(x, m)]
      })
      ink(
        c,
        blade(crest, (u) => 8 + Math.sin(u * 40 + m * 0.01) * 3),
        '#f2ffff',
        inkOf(s),
        1.6,
      )
    },
  }
}
