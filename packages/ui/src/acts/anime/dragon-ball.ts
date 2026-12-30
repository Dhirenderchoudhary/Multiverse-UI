import { blade, chunk, ease, glow, ink, lerp, noise, star } from '../../render/brush'
import { inkOf, inside, kick, others, rest, span, type Act } from '../stage'

/** The page lifts off the ground while it charges. Then the beam. */
export const dragonBall: Act = (a) => {
  const { s, front: c, back, hit, box, seed } = a,
    K = inkOf(s),
    fire = 1550,
    done = 2650
  const dir = hit[0] < box.x + box.w * 0.62 ? 1 : -1
  a.cue('rise', 1.1, 0.7)
  a.at(760, () => a.cue('rise', 1.2, 1.1))
  a.pieces.forEach((p) => {
    p.k = 34
    p.c = 7
    p.to.y = -26 - noise(p.i, seed) * 34
    p.to.r = (noise(p.i, seed + 1) - 0.5) * 13
  })
  a.at(fire, () => {
    a.flash()
    a.stop(150)
    a.shake(36)
    a.cue('boom', 1.7, 0.75)
    a.cue('beam', 1.4, 0.5)
    for (const p of others(a)) {
      const lane = Math.abs(p.y - hit[1]) < p.h / 2 + 74,
        ahead = (p.x - hit[0]) * dir > -20
      p.k = 60
      p.c = 9
      if (lane && ahead) {
        p.to.x = dir * (box.w + p.w)
        p.to.y = (noise(p.i, seed) - 0.5) * 120
        p.to.r = dir * (90 + noise(p.i, seed) * 200)
        p.v.x = dir * 2400
      } else {
        const away = p.y > hit[1] ? 1 : -1
        p.to.y = away * 46
        p.to.x = dir * 38
        p.to.r = dir * 7
        kick(p, 900, (away * Math.PI) / 2)
      }
    }
    if (a.hero) {
      a.hero.to = rest()
      a.hero.v.x = -dir * 900
    }
  })
  a.at(done, () => {
    a.cue('whoosh', 1, 0.8)
    for (const p of a.pieces) {
      p.to = rest()
      p.k = 120
      p.c = 14
    }
  })
  return {
    ms: done + 420,
    say: 60,
    step(m) {
      if (m < fire) {
        a.shake(1 + (m / fire) * 7)
        for (const p of a.pieces) p.p.x = (Math.random() - 0.5) * (m / fire) * 5
      } else if (m < done) a.shake(12)
    },
    back(m) {
      const k = span(m, 0, fire) * (1 - span(m, fire, 200))
      if (k <= 0) return
      back.translate(hit[0], hit[1])
      glow(back, 150 + 330 * k, 120 + 280 * k, s.secondary, 0.75)
    },
    front(m) {
      c.save()
      c.translate(hit[0], hit[1])
      if (m < fire) {
        const k = span(m, 0, fire),
          beat = Math.floor(m / 62),
          w = (a.hero ? a.hero.w / 2 : 50) + 22
        for (let i = 0; i < 11; i++) {
          const x = lerp(-w, w, i / 10),
            tall = (46 + 120 * k) * (0.6 + noise(i, beat) * 0.6) * (1 - Math.abs(i - 5) / 9)
          ink(
            c,
            blade(
              [
                [x, 34],
                [x * 1.12 + (noise(i, beat + 1) - 0.5) * 18, -tall * 0.4],
                [x * 0.8, -tall],
              ],
              (u) => 26 * (1 - u) * (0.4 + k),
            ),
            i % 2 ? s.secondary : '#fff6b8',
            s.primary,
            2.2,
          )
        }
      }
      c.restore()
      if (m < fire)
        for (let i = 0; i < 22; i++) {
          const x = box.x + noise(i, seed) * box.w,
            from = noise(i, seed + 3) * 900,
            k = (m - from) / 900
          if (k < 0) continue
          chunk(
            c,
            x,
            box.y + box.h + 12 - k * (120 + noise(i, seed + 1) * 260),
            4 + noise(i, seed + 2) * 9,
            m * 0.003 + i,
            ['#fff', s.secondary, s.primary],
            K,
          )
        }
      if (inside(m, fire, done - fire + 260)) {
        const grow = ease(span(m, fire, 140)),
          out = span(m, done - 60, 300),
          beat = Math.floor(m / 62),
          half = (64 + noise(beat, seed) * 16) * (1 - out)
        c.save()
        c.translate(hit[0], hit[1])
        c.scale(dir, 1)
        const far = Math.max(innerWidth, 1200) * grow
        for (const [w, color, line] of [
          [1, s.primary, K],
          [0.74, s.secondary, ''],
          [0.42, '#fff', ''],
        ] as const) {
          const h = half * w
          const beam = new Path2D()
          beam.moveTo(0, -h * 0.5)
          beam.quadraticCurveTo(70, -h * 1.15, 170, -h)
          for (let x = 200; x < far; x += 90) beam.lineTo(x, -h * (0.95 + noise(x, beat) * 0.16))
          beam.lineTo(far, h)
          for (let x = far - 60; x > 200; x -= 90) beam.lineTo(x, h * (0.95 + noise(x, beat + 1) * 0.16))
          beam.quadraticCurveTo(70, h * 1.15, 0, h * 0.5)
          beam.closePath()
          ink(c, beam, color, line || color, line ? 4 : 0)
        }
        const r = half * 1.35
        if (r > 2) {
          ink(c, star(13, r, r, 0.62, seed + beat), s.secondary, K, 4)
          ink(c, star(11, r * 0.66, r * 0.66, 0.7, seed + beat), '#fff', '#fff', 0)
        }
        c.restore()
      }
    },
  }
}
