import { blade, ink, lerp, noise, poly, type XY } from '../../render/brush'
import { inside, rest, span, type Act, type Piece, type Stage } from '../stage'

/** A blade passes through the scene along one line. What it crosses comes apart. */
function sever(a: Stage, through: XY, angle: number, gap: number, slide: number) {
  const nx = -Math.sin(angle),
    ny = Math.cos(angle),
    cut: Piece[] = []
  for (const p of a.pieces) {
    const halves = a.cut(p, through, angle)
    const shift = (q: Piece, way: number) => {
      q.k = 150
      q.c = 17
      q.to.x = nx * gap * way + Math.cos(angle) * slide * way
      q.to.y = ny * gap * way + Math.sin(angle) * slide * way
      q.to.r = way * 2.4
    }
    if (halves) {
      cut.push(p)
      shift(halves[0], -1)
      shift(halves[1], 1)
    } else shift(p, (p.x - through[0]) * nx + (p.y - through[1]) * ny > 0 ? 1 : -1)
  }
  return {
    close() {
      for (const p of a.pieces) p.to = rest()
      a.ghosts().forEach((q) => {
        q.to = rest()
        q.k = 420
        q.c = 34
      })
    },
    mend: () => cut.forEach((p) => a.mend(p)),
  }
}

/** One cut, right through the page. A beat of silence. Then it slides apart. */
export const bleach: Act = (a) => {
  const { s, front: c, box, seed } = a,
    hit: XY = [lerp(a.hit[0], box.x + box.w / 2, 0.8), lerp(a.hit[1], box.y + box.h / 2, 0.8)],
    K = '#0d0b16',
    angle = -0.42,
    long = Math.hypot(box.w, box.h) + 200
  let wound: ReturnType<typeof sever>
  a.cue('rise', 0.6, 1.5)
  if (a.hero) {
    a.hero.k = 300
    a.hero.to.sx = a.hero.to.sy = 0.9
  }
  a.at(420, () => {
    a.flash()
    a.stop(80)
    a.cue('slash', 1.7, 0.7)
    if (a.hero) a.hero.to = rest()
  })
  a.at(620, () => a.stop(300))
  a.at(640, () => {
    wound = sever(a, hit, angle, 13, 46)
    a.shake(26)
    a.cue('boom', 1.3, 0.9)
  })
  a.at(1950, () => {
    wound.close()
    a.cue('whoosh', 0.7, 1.4)
  })
  a.at(2230, () => {
    a.cue('clang', 0.7, 1.4)
    a.shake(9)
    wound.mend()
  })
  return {
    ms: 2300,
    say: 640,
    front(m) {
      c.translate(hit[0], hit[1])
      c.rotate(angle)
      const k = span(m, 420, 210)
      if (m > 380 && m < 760) {
        const fly = lerp(-long * 0.5, long * 0.62, k),
          out = span(m, 600, 160)
        const wave = (w: number) => {
          const p = new Path2D()
          p.moveTo(fly - 40, -230 * (1 - out))
          p.quadraticCurveTo(fly + 130, 0, fly - 40, 230 * (1 - out))
          p.quadraticCurveTo(fly + 130 - w, 0, fly - 40, -230 * (1 - out))
          return p
        }
        ink(c, wave(130), K, s.secondary, 7)
        c.fillStyle = s.secondary
        c.fill(wave(26))
      }
      const line = span(m, 440, 180),
        fade = span(m, 700, 260)
      if (line > 0 && fade < 1) {
        const cut: XY[] = [
          [-long * 0.5, 0],
          [0, 0],
          [lerp(-long * 0.5, long * 0.6, line), 0],
        ]
        ink(
          c,
          blade(cut, (u) => 17 * Math.sin(u * Math.PI) ** 0.4 * (1 - fade)),
          '#fff',
          K,
          3,
        )
      }
      if (inside(m, 640, 900))
        for (let i = 0; i < 26; i++) {
          const t = span(m, 640 + noise(i, seed) * 90, 700),
            x = (noise(i, seed + 1) - 0.5) * long * 0.9,
            way = i % 2 ? 1 : -1
          if (t <= 0 || t >= 1) continue
          const y = way * (10 + 130 * t * noise(i, seed + 2)),
            q = 15 * (1 - t)
          c.fillStyle = i % 3 ? K : s.secondary
          c.fill(
            poly([
              [x, y],
              [x + q, y + q * 0.3],
              [x + q * 0.3, y + q],
            ]),
          )
        }
    },
  }
}
