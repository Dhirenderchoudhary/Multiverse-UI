import { blade, ease, ink, lerp, noise, type XY } from '../../render/brush'
import { flower, leaf } from '../../render/props'
import { byDistance, inkOf, kick, now, rest, smooth, span, type Act } from '../stage'

/** It comes up from below and it takes its time, because it knows it has already won. */
export const poisonGarden: Act = (a) => {
  const { s, front: c, box, seed } = a,
    K = inkOf(s),
    marks = byDistance(a.pieces).slice(0, 14),
    wilt = 3000
  const vines = marks.map((p, i) => ({
    p,
    when: 60 + i * 60,
    x: lerp(box.x + 20, box.x + box.w - 20, (i + 0.5) / marks.length),
    way: noise(i, seed) > 0.5 ? 1 : -1,
  }))
  a.cue('whoosh', 0.7, 0.4)
  for (const { p, when, way } of vines) {
    a.at(when + 560, () => {
      p.k = 70
      p.c = 9
      p.to.y = 15
      p.to.x = way * 9
      p.to.r = way * (3 + noise(p.i, seed + 1) * 6)
      a.cue('thud', 0.3, 1.5)
    })
    a.at(when + 1050, () => a.cue('pop', 0.6, 0.8 + noise(p.i, seed) * 0.8))
  }
  a.at(wilt, () => {
    a.cue('whoosh', 0.9, 1.1)
    a.shake(6)
    for (const { p, way } of vines) {
      p.to = rest()
      p.k = 190
      p.c = 9
      kick(p, 260, -Math.PI / 2, -way * 160)
    }
  })
  return {
    ms: wilt + 620,
    say: 900,
    step(m) {
      if (m > 900 && m < wilt)
        for (const { p, way } of vines)
          p.to.r = way * (3 + noise(p.i, seed + 1) * 6) + Math.sin(m / 330 + p.i) * 2.6
    },
    front(m) {
      for (const { p, when, x, way } of vines) {
        const k = smooth(span(m, when, 620)) * (1 - smooth(span(m, wilt, 420)))
        if (k < 0.02) continue
        const [px, py] = now(p),
          hw = p.w / 2 + 5,
          hh = p.h / 2 + 4,
          foot = box.y + box.h + 12
        // Up from the ground, then once around whatever it finds.
        const full = Array.from({ length: 41 }, (_, j): XY => {
          const u = j / 40
          if (u < 0.55) {
            const v = u / 0.55
            return [
              lerp(x, px + way * hw, v) +
                Math.sin(v * 8 + p.i) * 20 * (1 - v) +
                Math.sin(m / 400 + p.i) * 5 * v,
              lerp(foot, py + hh, v ** 0.9),
            ]
          }
          const e = ((u - 0.55) / 0.45) * 4.4
          return [px + way * hw * Math.cos(e), py + hh * Math.cos(e * 0.5 + 0.2) - Math.sin(e) * hh * 0.5]
        })
        const stem = full.slice(0, Math.max(2, Math.ceil(k * 41)))
        ink(
          c,
          blade(stem, (u) => 13 * (1 - u * 0.72)),
          '#2f9a45',
          K,
          1.8,
        )
        for (let j = 5; j < stem.length - 1; j += 5) {
          const [ax, ay] = stem[j],
            [bx, by] = stem[j + 1]
          leaf(
            c,
            ax,
            ay,
            12 * Math.min(1, (stem.length - j) / 6),
            Math.atan2(by - ay, bx - ax) + (j % 2 ? 1 : -1),
            j % 2 ? '#62cf5c' : '#3fb551',
            K,
          )
        }
        const open = ease(span(m, when + 1000, 260)) * (1 - span(m, wilt, 240))
        flower(
          c,
          px - way * hw * 0.92,
          py - hh * 0.8,
          21 * open,
          m / 900 + p.i,
          [s.secondary, '#ff9ccb', '#ffe36b'],
          K,
        )
        flower(
          c,
          px + way * hw * 0.86,
          py + hh * 0.7,
          14 * open,
          -m / 800,
          ['#ffd1e6', s.secondary, '#ffe36b'],
          K,
        )
      }
      for (let i = 0; i < 40; i++) {
        const u = span(m, wilt + noise(i, seed + 4) * 120, 480)
        if (u <= 0 || u >= 1) continue
        const { p } = vines[i % vines.length]
        leaf(
          c,
          p.x + (noise(i, seed + 5) - 0.5) * p.w + Math.sin(u * 8 + i) * 26,
          p.y + (noise(i, seed + 6) - 0.7) * 60 + u * u * 150,
          10 * (1 - u * 0.7),
          u * 9 + i,
          i % 3 ? s.secondary : '#ffb8da',
          K,
        )
      }
    },
  }
}
