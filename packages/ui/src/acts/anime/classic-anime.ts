import { crescent, ease, ink, noise, star, tau, twinkle } from '../../render/brush'
import { byDistance, inkOf, now, span, type Act } from '../stage'

/** A transformation sequence, for everybody. */
export const classicAnime: Act = (a) => {
  const { s, front: c, back, hit, box, seed } = a,
    K = inkOf(s),
    marks = byDistance(a.pieces),
    gap = Math.min(90, 760 / marks.length),
    tones = ['#ff5f8f', '#ffb52e', '#ffe92a', '#4be3a0', '#4bb4ff', '#b07bff']
  const end = 620 + marks.length * gap
  a.cue('sparkle', 1.1, 0.8)
  marks.forEach((p, i) => {
    a.at(260 + i * gap, () => {
      p.filter = `brightness(0) invert(1) drop-shadow(0 0 7px ${tones[i % 6]})`
      p.k = 90
      p.c = 9
      p.to.y = -26
      p.v.sx = -17
      a.cue('sparkle', 0.4, 0.9 + i * 0.07)
    })
    a.at(260 + i * gap + 330, () => {
      p.filter = ''
      p.to.y = 0
      p.v.sx = p.v.sy = 4
      a.cue('pop', 0.4, 1.2 + i * 0.05)
    })
  })
  a.at(end, () => {
    a.cue('sparkle', 1.3, 1)
    a.cue('thud', 0.7, 1.4)
    a.shake(10)
    marks.forEach((p) => (p.v.y = -640))
  })
  return {
    ms: end + 640,
    back(m) {
      const k = ease(span(m, 0, 340)) * (1 - span(m, end + 280, 340))
      back.beginPath()
      back.rect(box.x, box.y, box.w, box.h)
      back.clip()
      back.translate(hit[0], hit[1])
      const far = Math.hypot(box.w, box.h)
      for (let i = 0; i < 24; i++) {
        const e = (i / 24) * tau + m * 0.0004
        back.fillStyle = tones[i % 6]
        back.globalAlpha = 0.55 * k
        back.beginPath()
        back.moveTo(0, 0)
        back.arc(0, 0, far * k, e, e + tau / 24)
        back.fill()
      }
    },
    front(m) {
      marks.forEach((p, i) => {
        const k = span(m, 200 + i * gap, 520)
        if (k <= 0 || k >= 1) return
        const [x, y] = now(p)
        c.save()
        c.translate(x, y)
        for (let j = 0; j < 2; j++)
          ink(
            c,
            crescent(
              p.w * 0.55 + 14,
              p.h * 0.4 + 12 + j * 9,
              k * 9 + j * 3,
              k * 9 + j * 3 + 2.7,
              13 * (1 - k),
            ),
            tones[(i + j * 2) % 6],
            K,
            1.8,
          )
        for (let j = 0; j < 5; j++) {
          const e = (j / 5) * tau + i,
            d = 30 + 70 * ease(k)
          ink(
            c,
            twinkle(Math.cos(e) * (d + p.w * 0.3), Math.sin(e) * d, 17 * Math.sin(k * Math.PI)),
            j % 2 ? '#fff' : s.secondary,
            K,
            1.6,
          )
        }
        c.restore()
      })
      const last = span(m, end, 560)
      if (last > 0 && last < 1)
        for (let i = 0; i < 26; i++) {
          const e = (i / 26) * tau + noise(i, seed),
            d = (90 + noise(i, seed + 1) * 460) * ease(last)
          c.save()
          c.translate(hit[0] + Math.cos(e) * d * 1.2, hit[1] + Math.sin(e) * d * 0.8 + 90 * last * last)
          c.rotate(m * 0.006 + i)
          const q = 17 * (1 - last)
          if (q > 1) ink(c, star(5, q, q, 0.45, i), tones[i % 6], K, 2)
          c.restore()
        }
    },
  }
}
