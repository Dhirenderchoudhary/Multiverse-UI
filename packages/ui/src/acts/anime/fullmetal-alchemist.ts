import { chunk, ease, ink, lerp, noise, poly, strike, tau, type XY } from '../../render/brush'
import { byDistance, inkOf, inside, now, rest, span, type Act } from '../stage'

/** Understand it, take it apart, build it again. The ground helps. */
export const fullmetalAlchemist: Act = (a) => {
  const { s, front: c, back, box, hit, seed } = a,
    K = inkOf(s),
    clap = 760,
    fall = 2300
  const marks = byDistance(a.pieces).slice(0, 16),
    foot = box.y + box.h + 10
  const posts = marks.map((p, i) => ({
    p,
    when: clap + 40 + i * 45,
    lift: 36 + noise(p.i, seed) * 62,
    wide: Math.max(17, Math.min(44, p.w * 0.13)),
  }))
  a.cue('rise', 0.8, 0.8)
  a.at(clap, () => {
    a.flash()
    a.stop(70)
    a.shake(20)
    a.cue('snap', 1.5, 0.7)
    a.cue('zap', 1.1)
  })
  for (const { p, when, lift } of posts)
    a.at(when, () => {
      p.k = 230
      p.c = 12
      p.to.y = -lift
      p.to.r = (noise(p.i, seed + 1) - 0.5) * 15
      p.filter = 'brightness(1.5) saturate(.6)'
      a.at(when + 160, () => (p.filter = ''))
      a.shake(6)
      a.cue('thud', 0.6, 0.8 + noise(p.i, seed) * 0.5)
    })
  a.at(fall, () => {
    a.shake(16)
    a.cue('snap', 1.3, 0.8)
    a.cue('zap', 0.9, 0.8)
    a.cue('boom', 0.7, 1.4)
    for (const { p } of posts) {
      p.to = rest()
      p.k = 240
      p.c = 14
    }
  })
  /** The pillar an element stands on. */
  const block = (cx: CanvasRenderingContext2D, x: number, top: number, wide: number, tilt: number) => {
    const d = wide * 0.5
    ink(
      cx,
      poly([
        [x - wide, foot],
        [x - wide, top + tilt],
        [x + wide, top - tilt],
        [x + wide, foot],
      ]),
      '#b7a58e',
      K,
      2.6,
    )
    ink(
      cx,
      poly([
        [x + wide, foot],
        [x + wide, top - tilt],
        [x + wide + d, top - tilt - d * 0.7],
        [x + wide + d, foot],
      ]),
      '#7c6a57',
      K,
      2.6,
    )
    cx.strokeStyle = K
    cx.lineWidth = 2
    for (let y = top + 34; y < foot; y += 38)
      cx.stroke(new Path2D(`M${x - wide} ${y}H${x + wide}l${d} ${-d * 0.7}`))
  }
  return {
    ms: fall + 620,
    say: clap,
    back(m) {
      for (const { p, when, wide } of posts) {
        const up = ease((m - when) / 170) * (1 - span(m, fall, 200))
        if (up <= 0) continue
        const [x, y] = now(p)
        block(back, x, lerp(foot, y + p.h / 2 + 2, up), wide, (p.p.r * Math.PI * wide) / 180)
      }
    },
    front(m) {
      const draw = ease(m / 680),
        fade = 1 - span(m, fall + 60, 380)
      // Broken ground, piled where each pillar came through.
      for (const { p, when, wide } of posts) {
        const up = ease((m - when) / 170) * (1 - span(m, fall, 260))
        if (up <= 0.05) continue
        for (let i = 0; i < 5; i++) {
          const size = (8 + noise(i, p.i) * 9) * up,
            x = now(p)[0] + (i / 4 - 0.4) * wide * 3
          chunk(c, x, foot - 4 + noise(i, p.i + 3) * 9, size, i + p.i, ['#d9c9b2', '#b7a58e', '#7c6a57'], K)
        }
      }
      c.save()
      c.translate(hit[0], hit[1])
      const R = Math.min(330, box.w * 0.36),
        turn = m / 1900,
        lines = new Path2D()
      const spot = (e: number, k: number): XY => [Math.cos(e) * R * k, Math.sin(e) * R * 0.62 * k]
      for (const k of [1, 0.9, 0.48]) {
        lines.moveTo(...spot(turn, k))
        lines.ellipse(0, 0, R * k, R * 0.62 * k, 0, turn, turn + tau * Math.min(0.9999, draw))
      }
      for (const [n, skip, k, way] of [
        [6, 2, 0.9, 1],
        [4, 1, 0.48, -1.6],
      ])
        for (let i = 0; i < n; i++) {
          const e = way * turn + (i / n) * tau,
            [ax, ay] = spot(e, k),
            [bx, by] = spot(e + (skip / n) * tau, k)
          lines.moveTo(ax, ay)
          lines.lineTo(lerp(ax, bx, draw), lerp(ay, by, draw))
        }
      const bright = m > clap && m < clap + 260 ? 1.7 : 1
      for (const [tone, wide] of [
        [K, 11],
        [s.secondary, 6],
        ['#fff', 2],
      ] as const) {
        c.strokeStyle = tone
        c.lineWidth = wide * fade * bright
        if (fade > 0.03) c.stroke(lines)
      }
      c.restore()
      const beat = Math.floor(m / 62),
        tones: [string, string, string] = [K, s.secondary, '#fff']
      for (const { p, when } of posts)
        for (const from of [when, fall]) {
          if (!inside(m, from, 360)) continue
          const [x, y] = now(p),
            k = 1 - span(m, from, 360)
          for (let j = 0; j < 4; j++) {
            const e = noise(j, beat + p.i) * tau
            strike(
              c,
              [x + Math.cos(e) * p.w * 0.4, y + Math.sin(e) * p.h * 0.4],
              [x + Math.cos(e) * (p.w * 0.5 + 60), y + Math.sin(e) * (p.h * 0.5 + 56)],
              13 * k,
              beat + j + p.i,
              tones,
              5,
            )
          }
        }
      const crumble = span(m, fall, 600)
      if (crumble > 0 && crumble < 1)
        for (const { p, lift, wide } of posts)
          for (let i = 0; i < 6; i++) {
            const n = i + p.i * 7,
              size = (7 + noise(n, seed) * 12) * (1 - crumble)
            chunk(
              c,
              p.x + (noise(n, seed + 1) - 0.5) * wide * 3 + (noise(n, seed + 2) - 0.5) * 190 * crumble,
              p.y +
                p.h / 2 -
                lift +
                noise(n, seed + 3) * 90 -
                Math.sin(crumble * 3) * 40 +
                300 * crumble ** 2,
              size,
              crumble * 9 + n,
              ['#f2e8d6', '#b7a58e', '#6e5c4a'],
              K,
            )
          }
    },
  }
}
