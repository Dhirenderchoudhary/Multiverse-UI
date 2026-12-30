import { blade, ink, lerp, noise, puff, type XY } from '../../render/brush'
import { inkOf, kick, now, rest, send, span, type Act } from '../stage'

/** The button itself takes off on cables and cuts its way round the page. */
export const attackOnTitan: Act = (a) => {
  const { s, front: c, back, box, seed } = a,
    K = inkOf(s),
    hero = a.hero ?? a.pieces[0]
  const marks = a.pieces.filter((p) => p !== hero).sort((p, q) => p.a - q.a),
    targets = marks.slice(0, 9),
    leg = Math.min(230, 1700 / Math.max(1, targets.length)),
    home = 260 + targets.length * leg
  const roof = (i: number): XY => [box.x + noise(i, seed) * box.w, box.y - 30 - noise(i, seed + 1) * 90]
  a.cue('whoosh', 1, 1.4)
  a.at(0, () => {
    hero.el.style.zIndex = '6'
    hero.k = 210
    hero.c = 17
  })
  targets.forEach((p, i) => {
    a.at(200 + i * leg, () => {
      send(hero, p.x, p.y)
      hero.v.r += i % 2 ? 1500 : -1500
      a.cue('whoosh', 0.55, 1.1 + noise(i, seed) * 0.5)
    })
    a.at(200 + i * leg + 140, () => {
      const e = -0.5 + noise(i, seed) * 1.1,
        halves = a.cut(p, now(p), e)
      a.cue('slash', 0.9, 0.9 + noise(i, seed) * 0.4)
      a.shake(9)
      halves?.forEach((q, j) => {
        const way = j ? 1 : -1
        q.k = 70
        q.c = 9
        q.to.x = -Math.sin(e) * 15 * way
        q.to.y = Math.cos(e) * 15 * way
        q.v.r = way * 210
        kick(q, 460, e + (way * Math.PI) / 2)
      })
    })
  })
  a.at(home, () => {
    hero.to = rest()
    hero.p.r %= 360
    a.cue('whoosh', 0.7)
  })
  a.at(home + 330, () => {
    a.cue('clang', 0.6, 1.2)
    a.ghosts().forEach((q) => {
      q.to = rest()
      q.k = 420
      q.c = 34
    })
  })
  a.at(home + 640, () => targets.forEach((p) => a.mend(p)))
  return {
    ms: home + 660,
    back(m) {
      // Steam.
      for (let i = 0; i < 12; i++) {
        const k = (m / 1500 + noise(i, seed)) % 1
        back.globalAlpha = 0.5
        puff(
          back,
          box.x + noise(i, seed + 4) * box.w,
          box.y + box.h - k * box.h * 0.8,
          (26 + noise(i, seed) * 34) * Math.sin(k * Math.PI),
          '#fff',
          '#dfe6d8',
          '#aeb9a6',
          i,
        )
      }
    },
    front(m) {
      const [x, y] = now(hero)
      if (m < home)
        for (let j = 0; j < 2; j++) {
          const [rx, ry] = roof(Math.floor((m - 200) / leg) * 2 + j)
          c.strokeStyle = K
          c.lineWidth = 3
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(rx, ry)
          c.stroke()
        }
      targets.forEach((p, i) => {
        const k = span(m, 200 + i * leg + 110, 260)
        if (k <= 0 || k >= 1) return
        c.save()
        c.translate(p.x, p.y)
        c.rotate(-0.5 + noise(i, seed) * 1.1)
        const w = p.w * 0.5 + 90
        ink(
          c,
          blade(
            [
              [lerp(-w, w, k * k), 0],
              [0, -10],
              [lerp(-w, w, Math.min(1, k * 3)), 0],
            ],
            (u) => 26 * Math.sin(u * Math.PI) * (1 - k),
          ),
          '#fff',
          K,
          2.6,
        )
        c.restore()
      })
    },
  }
}
