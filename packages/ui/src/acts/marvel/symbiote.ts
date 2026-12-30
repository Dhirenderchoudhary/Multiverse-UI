import { blade, ease, ink, noise, poly, tau, type XY } from '../../render/brush'
import { byDistance, kick, now, span, type Act } from '../stage'

function crescentAt(x: number, y: number, w: number) {
  const p = new Path2D()
  p.ellipse(x, y, w, 3.2, 0, 0, tau)
  return p
}

/** Something black and wet covers everything, breathes, and lets go. */
export const symbiote: Act = (a) => {
  const { s, front: c, hit, seed } = a,
    marks = byDistance(a.pieces),
    gap = Math.min(80, 620 / marks.length),
    leave = 1500 + marks.length * 20
  a.cue('splash', 0.9, 0.5)
  marks.forEach((p, i) => {
    a.at(120 + i * gap + 200, () => {
      a.cue('splash', 0.4, 0.5 + noise(i, seed) * 0.5)
      kick(p, 240)
    })
    a.at(leave + i * 26, () => {
      p.v.sx = 3.4
      p.v.sy = -3.4
      p.v.y = -260
    })
  })
  a.at(leave, () => {
    a.cue('splash', 1.1, 0.8)
    a.shake(12)
  })
  const goo = (x: number, y: number, w: number, h: number, grow: number, m: number) => {
    const points: XY[] = Array.from({ length: 40 }, (_, i) => {
      const e = (i / 40) * tau
      // A rounded box that never sits still.
      const cx = Math.sign(Math.cos(e)) * Math.abs(Math.cos(e)) ** 0.45,
        cy = Math.sign(Math.sin(e)) * Math.abs(Math.sin(e)) ** 0.45
      const wob = 1 + Math.sin(e * 5 + m * 0.011 + seed) * 0.035 + Math.sin(e * 3 - m * 0.007) * 0.04
      return [x + cx * w * wob * grow, y + cy * h * wob * grow]
    })
    return poly(points)
  }
  return {
    ms: leave + 600,
    say: 420,
    step(m) {
      for (const p of marks)
        if (m > 500 && m < leave) {
          p.p.sx = 1 + Math.sin(m / 90 + p.i) * 0.035
          p.p.sy = 1 - Math.sin(m / 90 + p.i) * 0.05
        }
    },
    front(m) {
      c.fillStyle = '#0b0a12'
      marks.forEach((p, i) => {
        const from = 120 + i * gap,
          reach = ease(span(m, from, 240)),
          out = span(m, leave + i * 26, 420)
        if (reach <= 0 || out >= 1) return
        const [x, y] = now(p)
        const n = 9,
          dx = x - hit[0],
          dy = y - hit[1]
        const arm = Array.from({ length: n }, (_, j): XY => {
          const u = (j / (n - 1)) * reach * (1 - out),
            sway = Math.sin(u * 7 + m * 0.009 + i) * 18 * Math.sin(u * Math.PI)
          return [hit[0] + dx * u - dy * 0.0012 * sway * 6, hit[1] + dy * u + sway]
        })
        ink(
          c,
          blade(arm, (u) => 21 - 27 * u * (1 - u) * 2),
          '#0b0a12',
          '#3a3650',
          1.4,
        )
        const cover = ease(span(m, from + 190, 260)) * (1 - out)
        if (cover > 0.02) {
          const shape = goo(x, y, p.w / 2 + 12, p.h / 2 + 11, cover, m + i * 90)
          ink(c, shape, '#0b0a12', '#4a4560', 2)
          c.save()
          c.clip(shape)
          c.fillStyle = '#8f88b8'
          for (let j = 0; j < 4; j++) {
            const u = (noise(j, i) - 0.5) * p.w * 0.8
            c.fill(crescentAt(x + u, y - p.h * 0.32 * cover + j * 3, 16 + noise(j, i + 2) * 22))
          }
          c.restore()
        }
        if (out > 0)
          for (let j = 0; j < 4; j++) {
            const q = (5 + noise(j, i) * 7) * (1 - out)
            c.fillStyle = '#0b0a12'
            c.beginPath()
            c.ellipse(
              x + (noise(j, i + 1) - 0.5) * p.w,
              y + p.h / 2 + out * out * (120 + 160 * noise(j, i + 3)),
              q * 0.7,
              q * 1.5,
              0,
              0,
              tau,
            )
            c.fill()
          }
      })
      ink(c, goo(hit[0], hit[1], 30, 24, 1 - span(m, leave, 400), m), '#0b0a12', s.secondary, 1)
    },
  }
}
