import { glow, ink, lerp, noise, poly, puff, tau } from '../../render/brush'
import { crow } from '../../render/props'
import { inkOf, kick, others, rest, smooth, span, type Act } from '../stage'

/** Nothing on the page has moved. It only looks that way to you. */
export const fearToxin: Act = (a) => {
  const { s, front: c, back, box, hit, seed } = a,
    K = inkOf(s),
    over = 3100,
    marks = others(a)
  const doubles = [...marks]
    .sort((p, q) => noise(p.i, seed) - noise(q.i, seed))
    .slice(0, 6)
    .map((p) => {
      const q = a.ghost(p)
      q.opacity = 0
      q.k = 40
      q.c = 7
      return q
    })
  a.cue('dust', 1.2, 0.5)
  for (const when of [700, 1500, 2250])
    a.at(when, () => {
      a.cue('slash', 0.5, 0.5)
      a.cue('thud', 0.8, 0.6)
      a.shake(8)
      for (const p of marks) kick(p, 260, noise(p.i, seed + when) * tau, (noise(p.i, when) - 0.5) * 300)
    })
  a.at(over, () => {
    a.flash()
    a.stop(120)
    a.cue('snap', 1.4)
    for (const p of a.pieces) {
      p.to = rest()
      p.filter = ''
      p.k = 300
      p.c = 22
    }
    for (const q of doubles) q.opacity = 0
  })
  return {
    ms: over + 260,
    say: 700,
    step(m) {
      if (m > over) return
      const e = smooth(span(m, 200, 900))
      for (const p of a.pieces) {
        const n = p.i * 1.7 + seed
        p.k = 70
        p.c = 9
        p.to.x = Math.sin(m / 290 + n) * 24 * e
        p.to.y = Math.cos(m / 340 + n * 1.3) * 15 * e
        p.to.r = Math.sin(m / 380 + n) * 8 * e
        p.to.sx = 1 + Math.sin(m / 210 + n) * 0.17 * e
        p.to.sy = 1 - Math.sin(m / 210 + n) * 0.24 * e
        p.filter = `hue-rotate(${Math.round(Math.sin(m / 420 + n) * 75 * e)}deg) contrast(${(1 + 0.35 * e).toFixed(2)})`
      }
      doubles.forEach((q, i) => {
        const pulse = Math.sin(m / 460 + i * 2)
        q.opacity = Math.max(0, pulse * 0.42 * e)
        q.to.sx = q.to.sy = 1.35 + pulse * 0.25
        q.to.x = Math.cos(m / 520 + i) * 60
        q.to.y = -24 + Math.sin(m / 610 + i) * 40
        q.filter = 'hue-rotate(80deg) contrast(1.5) blur(1.5px)'
      })
    },
    back(m) {
      back.translate(hit[0], hit[1])
      glow(back, box.w * 0.6, box.h * 0.7, s.primary, 0.55 * span(m, 0, 700) * (1 - span(m, over, 200)))
    },
    front(m) {
      const e = smooth(span(m, 100, 900)) * (1 - span(m, over, 120))
      if (e > 0) {
        const dark = c.createRadialGradient(
          hit[0],
          hit[1],
          120,
          hit[0],
          hit[1],
          Math.max(box.w, box.h) * 0.72,
        )
        dark.addColorStop(0, 'rgba(10,8,4,0)')
        dark.addColorStop(1, `rgba(10,8,4,${(0.82 * e).toFixed(3)})`)
        c.fillStyle = dark
        c.fillRect(0, 0, innerWidth, innerHeight)
      }
      // Eyes open wherever you are not looking.
      for (let i = 0; i < 9; i++) {
        const open = Math.sin(m / 300 + i * 2.6) - 0.35
        if (open <= 0 || e < 0.4) continue
        const edge = (i / 9) * tau + Math.floor((m / 300 + i * 2.6) / tau) * 1.3,
          x = box.x + box.w / 2 + Math.cos(edge) * box.w * 0.45,
          y = box.y + box.h / 2 + Math.sin(edge) * box.h * 0.42,
          q = 17 + noise(i, seed) * 15
        c.fillStyle = s.secondary
        for (const d of [-1, 1])
          c.fill(
            poly([
              [x + d * q * 0.35, y + q * 0.12],
              [x + d * q * 1.25, y - q * 0.42 * open * 1.6],
              [x + d * q * 1.05, y + q * 0.2],
              [x + d * q * 0.6, y + q * 0.32 * open * 1.6],
            ]),
          )
      }
      for (const [flock, when] of [700, 1500, 2250].entries())
        for (let i = 0; i < 13; i++) {
          const u = span(m, when + noise(i, seed + flock) * 260, 760)
          if (u <= 0 || u >= 1) continue
          const way = flock % 2 ? -1 : 1,
            x = way > 0 ? lerp(-60, innerWidth + 60, u) : lerp(innerWidth + 60, -60, u),
            y = box.y + box.h * (0.12 + noise(i, seed + flock + 3) * 0.7) + Math.sin(u * 7 + i) * 40
          ink(c, crow(x, y, 20 + noise(i, seed + 5) * 24, m / 34 + i * 2), '#07080c', s.primary, 1.4)
        }
      for (let i = 0; i < 22; i++) {
        const k = (noise(i, seed + 6) + m / 2600) % 1,
          q = (30 + noise(i, seed + 7) * 46) * Math.sin(Math.PI * k) * e
        puff(
          c,
          box.x + noise(i, seed + 8) * box.w + Math.sin(m / 600 + i) * 40,
          box.y + box.h + 20 - k * 150,
          q,
          i % 3 ? '#9a5a1c' : '#a9c832',
          i % 3 ? '#4f2a0c' : '#5b7413',
          K,
          i + m / 1400,
        )
      }
    },
  }
}
