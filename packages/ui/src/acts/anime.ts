import {
  blade,
  blast,
  chunk,
  crescent,
  ease,
  glow,
  ink,
  lerp,
  noise,
  poly,
  puff,
  sector,
  star,
  strike,
  tau,
  twinkle,
  wedges,
  type XY,
} from '../render/brush'
import { fist, heart, moon } from '../render/props'
import { byDistance, inkOf, kick, now, others, rest, send, type Act, type Piece, type Stage } from './stage'

const span = (m: number, from: number, long: number) => Math.min(1, Math.max(0, (m - from) / long))
const inside = (m: number, from: number, long: number) => m >= from && m < from + long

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

export const anime: Record<string, Act> = {
  // Shadow clones. The button you pressed is suddenly everywhere.
  chakra: (a) => {
    const { s, front: c, box, seed } = a,
      real = a.hero ?? a.pieces[0]
    const clones: { p: Piece; when: number; out: number }[] = []
    a.cue('pop', 1, 0.7)
    for (let i = 0; i < 9; i++)
      a.at(180 + i * 75, () => {
        const p = a.ghost(real)
        // Spread over a loose grid so the clones cover the scene.
        const col = i % 3,
          row = Math.floor(i / 3)
        const x = box.x + ((col + 0.5 + (noise(i, seed) - 0.5) * 0.6) / 3) * box.w,
          y = box.y + ((row + 0.5 + (noise(i, seed + 1) - 0.5) * 0.6) / 3) * box.h
        p.el.style.zIndex = '4'
        p.k = 190
        p.c = 14
        p.p.x = p.to.x = x - p.x
        p.p.y = p.to.y = y - p.y
        p.to.r = (noise(i, seed + 2) - 0.5) * 34
        p.p.sx = p.p.sy = 0.2
        clones.push({ p, when: 180 + i * 75, out: 1700 + i * 62 })
        a.cue('pop', 0.7, 0.8 + noise(i, seed) * 0.8)
        others(a).forEach((q) => {
          const d = Math.hypot(q.x - x, q.y - y)
          if (d < 190) kick(q, 340, Math.atan2(q.y - y, q.x - x), 90)
        })
      })
    for (const when of [1080, 1300])
      a.at(when, () => {
        a.cue('thud', 0.8, 1.2)
        a.shake(9)
        for (const { p } of clones) {
          p.v.sy = -7
          p.v.sx = 4
          p.v.y = -330
        }
      })
    for (let i = 0; i < 9; i++)
      a.at(1700 + i * 62, () => {
        if (clones[i]) clones[i].p.opacity = 0
        a.cue('pop', 0.45, 1.3 + i * 0.06)
      })
    return {
      ms: 2700,
      front(m) {
        const cloud = (x: number, y: number, k: number, i: number) => {
          if (k <= 0 || k >= 1) return
          for (let j = 0; j < 5; j++) {
            const e = (j / 5) * tau + i,
              d = 26 + 46 * ease(k)
            puff(
              c,
              x + Math.cos(e) * d * 1.3,
              y + Math.sin(e) * d * 0.8 - k * 26,
              30 * (1 - k ** 2) * (0.7 + noise(j, i) * 0.5),
              '#fff',
              '#cfdcff',
              inkOf(s),
              j + i,
            )
          }
        }
        clones.forEach(({ p, when, out }, i) => {
          const [x, y] = now(p)
          cloud(x, y, span(m, when, 430), i)
          cloud(x, y, span(m, out, 480), i + 9)
        })
      },
    }
  },
  // The page lifts off the ground while it charges. Then the beam.
  'dragon-ball': (a) => {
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
  },
  // A river threads through every element and carries it along.
  'demon-slayer': (a) => {
    const { s, front: c, hit, seed } = a,
      K = inkOf(s)
    // Row by row, turning back at the end of each, like water over a terrace.
    const rows = [...a.pieces].sort((p, q) => p.y - q.y),
      path: XY[] = [hit]
    const order: Piece[] = []
    while (rows.length) {
      const top = rows[0].y,
        row = rows.splice(0, rows.filter((p) => p.y < top + 46).length)
      row.sort((p, q) => (order.length % 2 ? q.x - p.x : p.x - q.x))
      order.push(...row)
    }
    order.forEach((p, i) => {
      const lean = i % 2 ? 1 : -1
      path.push(
        [p.x - p.w * 0.36, p.y + lean * (p.h * 0.5 + 16)],
        [p.x + p.w * 0.36, p.y - lean * (p.h * 0.5 + 16)],
      )
    })
    const at = (u: number): XY => {
      const n = path.length - 1,
        f = Math.min(n - 0.001, Math.max(0, u * n)),
        i = Math.floor(f),
        k = f - i
      const g = (j: number) => path[Math.max(0, Math.min(n, j))]
      return [0, 1].map((q) => {
        const [p0, p1, p2, p3] = [g(i - 1)[q], g(i)[q], g(i + 1)[q], g(i + 2)[q]]
        return (
          0.5 *
          (2 * p1 +
            (p2 - p0) * k +
            (2 * p0 - 5 * p1 + 4 * p2 - p3) * k * k +
            (3 * p1 - p0 - 3 * p2 + p3) * k ** 3)
        )
      }) as unknown as XY
    }
    const long = Math.min(2100, 700 + order.length * 130)
    a.cue('splash', 1.1, 0.7)
    order.forEach((p, i) =>
      a.at(((i * 2 + 1.5) / path.length) * long, () => {
        const lean = i % 2 ? 1 : -1
        p.k = 90
        p.c = 7
        kick(p, 760, (-lean * Math.PI) / 2, lean * 420)
        p.v.x += 300 * lean
        a.cue('splash', 0.4, 0.8 + noise(i, seed) * 0.7)
        if (i % 3 === 0) a.cue('slash', 0.5, 1.1)
      }),
    )
    return {
      ms: long + 520,
      front(m) {
        const head = m / long,
          tail = Math.max(0, head - 0.42),
          top = Math.min(1, head)
        if (tail >= 1) return
        const line = Array.from({ length: 80 }, (_, i) => at(lerp(tail, top, i / 79)))
        const w = (k: number) => 58 * Math.sin(Math.PI * Math.min(1, k * 0.86 + 0.02)) ** 0.7
        ink(c, blade(line, w), '#0a5aa8', K, 3.4)
        c.fillStyle = s.primary
        c.fill(blade(line, (k) => w(k) * 0.76))
        c.fillStyle = s.secondary
        c.fill(
          blade(
            line.map(([x, y], i): XY => [x + Math.sin(i * 0.5) * 4, y - w(i / 79) * 0.17]),
            (k) => w(k) * 0.3,
          ),
        )
        c.fillStyle = '#fff'
        c.fill(
          blade(
            line.map(([x, y], i): XY => [x, y + w(i / 79) * 0.24]),
            (k) => w(k) * 0.1,
          ),
        )
        // Foam curls off the leading edge.
        for (let i = 0; i < 13; i++) {
          const j = 79 - i * 5,
            [x, y] = line[Math.max(0, j)],
            q = (17 - i * 0.7) * (0.7 + noise(i, seed) * 0.5)
          const e = noise(i, seed + 1) * tau,
            d = w(j / 79) * 0.5
          c.save()
          c.translate(x + Math.cos(e) * d, y + Math.sin(e) * d)
          c.rotate(m * 0.008 + i)
          ink(c, crescent(q, q, 0, 4.6, q * 0.62, 0.6), '#fff', K, 1.8)
          c.restore()
        }
      },
    }
  },
  // Blue pulls everything into one point. Red sends it back.
  'jujutsu-kaisen': (a) => {
    const { s, front: c, back, hit, seed, box } = a,
      turn = 1250,
      marks = others(a)
    const mid: XY = [lerp(hit[0], box.x + box.w / 2, 0.55), lerp(hit[1], box.y + box.h / 2, 0.55)]
    a.cue('rise', 1.2, 0.55)
    marks.forEach((p) => {
      p.k = 22
      p.c = 3.6
      p.v.x = -Math.sin(p.a) * 500
      p.v.y = Math.cos(p.a) * 500
    })
    a.at(turn, () => {
      a.flash()
      a.stop(230)
    })
    a.at(turn + 20, () => {
      a.shake(40)
      a.cue('boom', 1.7, 0.9)
      a.cue('zap', 0.8)
      marks.forEach((p) => {
        const e = Math.atan2(p.y - mid[1], p.x - mid[0])
        p.to = rest()
        p.to.x = Math.cos(e) * 90
        p.to.y = Math.sin(e) * 70
        p.k = 90
        p.c = 9
        kick(p, 2300, e, (noise(p.i, seed) - 0.5) * 900)
      })
    })
    a.at(turn + 520, () => marks.forEach((p) => (p.to = rest())))
    return {
      ms: turn + 760,
      say: turn,
      step(m) {
        if (m >= turn) return
        const k = span(m, 0, turn) ** 1.7
        for (const p of marks) {
          send(p, lerp(p.x, mid[0], k * 1.02), lerp(p.y, mid[1], k * 1.02))
          p.k = 24 + k * 260
          p.to.r = k * (noise(p.i, seed) > 0.5 ? 240 : -240)
          p.to.sx = p.to.sy = 1 - k * 0.72
        }
        a.shake(k * 5)
      },
      back(m) {
        const k = span(m, 0, turn)
        if (m > turn) return
        back.translate(mid[0], mid[1])
        for (let i = 0; i < 3; i++) {
          const r = (1.25 - ((m / 640 + i / 3) % 1)) * 330
          ink(
            back,
            crescent(r * 1.3, r, m * 0.004 + i * 2, m * 0.004 + i * 2 + 3.6, 13 * k),
            '#5b8bff',
            inkOf(s),
            1.4,
          )
        }
      },
      front(m) {
        c.translate(mid[0], mid[1])
        if (m < turn) {
          const k = span(m, 0, turn),
            r = 12 + 44 * k
          glow(c, r * 4, r * 4, '#2f6bff', 0.75 * k)
          ink(c, star(22, r, r, 0.92, seed + Math.floor(m / 62)), '#0b1240', '#8fb4ff', 4)
          c.fillStyle = '#fff'
          c.beginPath()
          c.arc(-r * 0.25, -r * 0.3, r * 0.2, 0, tau)
          c.fill()
        } else {
          const k = span(m, turn, 620),
            r = 70 + 560 * ease(k)
          if (k >= 1) return
          blast(c, 760, 560, k, seed, s.primary, inkOf(s), '#efe4ff', 24)
          blast(c, 520, 380, k, seed + 2, '#ff2f5e', inkOf(s), '#2f6bff', 14)
          for (let i = 0; i < 6; i++) {
            const e = (i / 6) * tau + seed
            strike(
              c,
              [Math.cos(e) * r * 0.5, Math.sin(e) * r * 0.4],
              [Math.cos(e) * r * 1.3, Math.sin(e) * r],
              20 * (1 - k),
              seed + i + Math.floor(m / 62),
              ['#12051f', s.secondary, '#fff'],
              6,
            )
          }
        }
      },
    }
  },
  // A rubber arm, twenty times over.
  'one-piece': (a) => {
    const { s, front: c, hit, seed } = a,
      K = inkOf(s),
      marks = others(a)
    const n = Math.max(16, Math.min(26, marks.length * 2)),
      wind = 420,
      gap = 62,
      end = wind + n * gap
    const blows = Array.from({ length: n }, (_, i) => {
      const p = marks[Math.floor(noise(i, seed) * marks.length)] ?? marks[0]
      return {
        p,
        when: wind + i * gap,
        off: [(noise(i, seed + 1) - 0.5) * p.w * 0.6, (noise(i, seed + 2) - 0.5) * p.h * 0.5] as XY,
      }
    })
    a.cue('boing', 1, 0.6)
    if (a.hero) {
      a.hero.k = 60
      a.hero.to.sx = 0.7
      a.hero.to.sy = 1.3
    }
    a.at(wind, () => {
      if (a.hero) a.hero.to = rest()
    })
    blows.forEach(({ p, when }, i) =>
      a.at(when, () => {
        p.k = 130
        p.c = 8
        kick(p, 860, p.a + (noise(i, seed) - 0.5), (noise(i, seed + 5) - 0.5) * 520)
        p.v.sx = -4
        p.v.sy = 3
        a.shake(8)
        a.cue('thud', 0.5, 1 + noise(i, seed) * 0.7)
      }),
    )
    a.at(end + 240, () => {
      a.flash()
      a.stop(110)
      a.shake(34)
      a.cue('boom', 1.5, 1)
      marks.forEach((p) => kick(p, 2100, p.a, (noise(p.i, seed) - 0.5) * 700))
    })
    const fist = (x: number, y: number, e: number, size: number, bend: number) => {
      const dx = x - hit[0],
        dy = y - hit[1]
      const arm: XY[] = [hit, [hit[0] + dx * 0.5 - dy * bend, hit[1] + dy * 0.5 + dx * bend], [x, y]]
      ink(
        c,
        blade(arm, () => size * 0.62),
        '#ffd2a8',
        K,
        2.6,
      )
      c.save()
      c.translate(x, y)
      c.rotate(e)
      const hand = new Path2D()
      hand.roundRect(-size * 0.55, -size * 0.72, size * 1.3, size * 1.44, size * 0.42)
      ink(c, hand, '#ffd2a8', K, 2.8)
      c.strokeStyle = K
      c.lineWidth = 2.4
      c.beginPath()
      for (const y0 of [-0.34, 0, 0.34]) {
        c.moveTo(size * 0.72, y0 * size)
        c.lineTo(size * 0.26, y0 * size)
      }
      c.stroke()
      c.restore()
    }
    return {
      ms: end + 560,
      say: end + 240,
      front(m) {
        blows.forEach(({ p, when, off }, i) => {
          const k = span(m, when - 62, 190)
          if (k <= 0 || k >= 1) return
          const out = k < 0.4 ? ease(k / 0.4) : 1 - (k - 0.4) / 0.6
          const x = lerp(hit[0], p.x + off[0], out),
            y = lerp(hit[1], p.y + off[1], out)
          fist(x, y, p.a, 25, (noise(i, seed + 3) - 0.5) * 0.4)
          if (inside(m, when, 125)) {
            c.save()
            c.translate(p.x + off[0], p.y + off[1])
            const r = 46 * ease(span(m, when - 30, 100))
            ink(c, star(9, r, r, 0.5, i), i % 2 ? s.secondary : '#ff9d2e', K, 2.6)
            ink(c, star(9, r * 0.55, r * 0.55, 0.55, i + 1), '#fff', K, 0)
            c.restore()
          }
        })
        const last = span(m, end + 240, 320)
        if (last > 0 && last < 1) {
          c.translate(hit[0], hit[1])
          const r = 110 + 520 * ease(last)
          blast(c, 700, 520, last, seed, s.secondary, K, '#fff', 22)
          c.fillStyle = s.primary
          c.fill(wedges(26, [r * 0.7, r * 0.5], [r * 1.5, r * 1.1], 12 * (1 - last), seed))
        }
      },
    }
  },
  // The button itself takes off on cables and cuts its way round the page.
  'attack-on-titan': (a) => {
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
  },
  // One cut, right through the page. A beat of silence. Then it slides apart.
  bleach: (a) => {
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
  },
  // Everything falls. Then its shadow stands up.
  'solo-leveling': (a) => {
    const { s, front: c, back, box, seed, hit } = a,
      marks = others(a),
      rise = 1250,
      wake = 2700
    const army: Piece[] = []
    marks.forEach((p, i) => {
      a.at(120 + i * 45, () => {
        p.k = 46
        p.c = 9
        p.to.y = 16
        p.to.r = (noise(i, seed) > 0.5 ? 1 : -1) * (9 + noise(i, seed + 1) * 13)
        p.filter = 'grayscale(1) brightness(.72)'
        a.cue('thud', 0.4, 0.6 + noise(i, seed) * 0.3)
      })
    })
    a.at(rise, () => {
      a.flash()
      a.shake(16)
      a.cue('boom', 1.1, 0.6)
      a.cue('portal', 1.3, 0.5)
      marks.slice(0, 12).forEach((p) => {
        const g = a.ghost(p)
        g.filter = `brightness(0) drop-shadow(0 0 1px ${s.secondary}) drop-shadow(0 0 9px ${s.primary})`
        g.opacity = 0.9
        g.k = 40
        g.c = 7
        g.p.y = 60
        g.p.sy = 0.2
        g.to = { x: 0, y: -30 - noise(p.i, seed) * 16, r: 0, sx: 1.05, sy: 1.05 }
        army.push(g)
      })
    })
    a.at(2150, () => {
      a.cue('thud', 1, 0.7)
      a.shake(9)
      army.forEach((g) => (g.v.y = 420))
    })
    a.at(wake, () => {
      a.cue('whoosh', 1, 0.7)
      army.forEach((g) => {
        g.to.y = 40
        g.to.sy = 0.1
        g.opacity = 0
      })
      marks.forEach((p) => {
        p.to = rest()
        p.filter = ''
        p.k = 200
        p.c = 11
        p.v.y = -420
      })
    })
    return {
      ms: wake + 260,
      say: rise,
      back(m) {
        const k = span(m, 700, 700) * (1 - span(m, wake, 240))
        if (k <= 0) return
        const shade = back.createLinearGradient(0, box.y, 0, box.y + box.h)
        shade.addColorStop(0, '#12062a00')
        shade.addColorStop(1, '#12062ae0')
        back.globalAlpha = k
        back.fillStyle = shade
        back.fillRect(box.x, box.y, box.w, box.h)
      },
      front(m) {
        const k = span(m, rise - 260, 500) * (1 - span(m, wake, 240)),
          beat = Math.floor(m / 62)
        if (k > 0)
          for (const p of marks)
            for (let i = 0; i < 5; i++) {
              const x = p.x + (i / 4 - 0.5) * p.w * 0.94,
                tall = (34 + noise(i + p.i, beat) * 54) * k
              ink(
                c,
                blade(
                  [
                    [x, p.y + p.h / 2 + 10],
                    [x + (noise(i, beat) - 0.5) * 16, p.y + p.h / 2 - tall * 0.5],
                    [x + (noise(i, beat + 1) - 0.5) * 12, p.y + p.h / 2 - tall],
                  ],
                  (u) => 15 * (1 - u),
                ),
                i % 2 ? '#1a0b3a' : s.primary,
                i % 2 ? s.secondary : '#1a0b3a',
                1.4,
              )
            }
        c.translate(hit[0], hit[1])
        const ring = span(m, rise, 460)
        if (ring > 0 && ring < 1) {
          const r = 40 + 560 * ease(ring)
          ink(c, crescent(r, r * 0.5, 0, tau * 0.999, 30 * (1 - ring), 0.1), s.secondary, '#1a0b3a', 4)
        }
      },
    }
  },
  // The wind from one punch.
  'my-hero-academia': (a) => {
    const { s, front: c, hit, box, seed } = a,
      K = inkOf(s),
      dir = hit[0] < box.x + box.w * 0.62 ? 1 : -1,
      blow = 520,
      calm = 1750
    a.cue('rise', 0.9, 1.4)
    if (a.hero) {
      a.hero.k = 200
      a.hero.to = { x: -dir * 34, y: 6, r: -dir * 9, sx: 0.88, sy: 1.1 }
    }
    a.at(blow, () => {
      a.flash()
      a.stop(140)
      a.shake(36)
      a.cue('boom', 1.7, 1)
      a.cue('whoosh', 1.4, 0.5)
      if (a.hero) {
        a.hero.to = rest()
        a.hero.v.x = dir * 1500
      }
      for (const p of others(a)) {
        const near = Math.max(0.35, 1 - p.d / 900)
        p.k = 70
        p.c = 9
        p.to.x = dir * 130 * near
        p.to.y = ((p.y - hit[1]) / 6) * near
        p.to.r = dir * 15 * near
        p.v.x = dir * 1500 * near
      }
    })
    a.at(calm, () => {
      a.cue('whoosh', 0.6, 0.7)
      others(a).forEach((p) => {
        p.to = rest()
        p.k = 130
        p.c = 9
      })
    })
    return {
      ms: calm + 160,
      say: blow,
      step(m, dt) {
        if (m < blow || m > calm) return
        // Everything flutters like washing on a line.
        for (const p of others(a)) {
          p.v.r += Math.sin(m / 34 + p.i * 1.3) * 5200 * dt
          p.v.y += Math.sin(m / 41 + p.i) * 5200 * dt
        }
        a.shake(7 * (1 - span(m, blow, calm - blow)))
      },
      front(m) {
        const beat = Math.floor(m / 62)
        c.save()
        c.translate(hit[0], hit[1])
        if (m < blow + 200) {
          const k = span(m, 0, blow) * (1 - span(m, blow, 200))
          for (let i = 0; i < 6; i++) {
            const e = noise(i, beat + seed) * tau,
              w = (a.hero?.w ?? 90) * 0.5
            strike(
              c,
              [Math.cos(e) * w, Math.sin(e) * 26],
              [Math.cos(e + 0.7) * (w + 46), Math.sin(e + 0.7) * 72],
              13 * k,
              beat + i,
              ['#063d28', s.secondary, '#fff'],
              5,
            )
          }
        }
        const k = span(m, blow, 460)
        if (k > 0 && k < 1) {
          blast(c, 460, 380, k, seed, s.secondary, K, '#fff', 18)
        }
        c.restore()
        if (inside(m, blow, calm - blow)) {
          const fade = 1 - span(m, blow + 500, calm - blow - 500)
          for (let i = 0; i < 30; i++) {
            const y = box.y - 20 + noise(i, seed) * (box.h + 40),
              u = (m / 330 + noise(i, seed + 1) * 3) % 1,
              x = hit[0] + dir * lerp(-80, box.w + 160, u),
              len = 110 + noise(i, seed + 2) * 230
            c.fillStyle = i % 4 ? '#fff' : s.secondary
            const gust = blade(
              [
                [x - dir * len, y - ((y - hit[1]) / 9) * 0.4],
                [x, y],
              ],
              (q) => (4 + noise(i, seed + 3) * 8) * q * fade,
            )
            ink(c, gust, i % 4 ? '#fff' : s.secondary, K, i % 3 ? 0 : 1.4)
          }
          for (let i = 0; i < 12; i++) {
            const u = (m / 520 + noise(i, seed + 6)) % 1
            chunk(
              c,
              hit[0] + dir * u * (box.w + 100),
              box.y + box.h - 14 - Math.sin(u * Math.PI) * 90 * noise(i, seed + 7),
              (5 + noise(i, seed + 8) * 8) * fade,
              m * 0.012 + i,
              ['#fff', s.secondary, s.primary],
              K,
            )
          }
        }
      },
    }
  },
  // Pull the cord. The bar goes straight down through the page.
  'chainsaw-man': (a) => {
    const { s, front: c, hit, box, seed } = a,
      K = inkOf(s),
      start = 380,
      long = 1150,
      x = Math.max(box.x + 60, Math.min(box.x + box.w - 60, hit[0])),
      top = box.y - 60,
      low = box.y + box.h + 50
    const tip = (m: number) => lerp(top, low, span(m, start, long)),
      done = new Set<Piece>()
    a.cue('saw', 0.7, 0.5)
    a.at(170, () => a.cue('saw', 0.8, 0.6))
    a.at(start, () => a.cue('saw', 1.3, 1))
    a.at(start + 480, () => a.cue('saw', 1.3, 1.15))
    a.at(start + 860, () => a.cue('saw', 1.2, 1.3))
    a.at(start + long + 40, () => {
      a.shake(24)
      a.cue('boom', 0.9, 1.2)
      a.ghosts().forEach((q) => {
        q.to.x *= 2.3
        q.v.x += Math.sign(q.to.x) * 500
      })
    })
    a.at(start + long + 900, () => {
      a.pieces.forEach((p) => (p.to = rest()))
      a.ghosts().forEach((q) => {
        q.to = rest()
        q.k = 380
        q.c = 32
      })
    })
    a.at(start + long + 1200, () => {
      a.cue('clang', 0.7, 0.9)
      a.shake(8)
      done.forEach((p) => a.mend(p))
    })
    return {
      ms: start + long + 1240,
      say: start,
      step(m) {
        if (m < start || m > start + long) return
        a.shake(7)
        const y = tip(m)
        for (const p of a.pieces) {
          const touching = Math.abs(p.x - x) < p.w / 2 && y > p.y - p.h / 2
          if (touching && !done.has(p)) {
            if (y < p.y + p.h / 2) {
              // It fights the blade before it gives.
              p.p.x = (Math.random() - 0.5) * 11
              p.p.r = (Math.random() - 0.5) * 4
              continue
            }
            done.add(p)
            p.p = rest()
            a.cut(p, [x, p.y], Math.PI / 2)?.forEach((q, i) => {
              const way = i ? -1 : 1
              q.k = 110
              q.c = 9
              q.to.x = way * 17
              q.to.r = way * 5
              q.v.x = way * 520
            })
          } else if (!touching && !p.ghost && Math.abs(y - p.y) < 40) kick(p, 34, p.x > x ? 0 : Math.PI)
        }
      },
      front(m) {
        const y = tip(m),
          out = span(m, start + long, 240)
        if (out >= 1) return
        const jig = (Math.random() - 0.5) * 5
        c.save()
        c.translate(x + jig, y + out * 240)
        const wide = 25,
          tall = 330
        const bar = new Path2D()
        bar.roundRect(-wide, -tall, wide * 2, tall, [0, 0, wide, wide])
        // Teeth run down one side and up the other.
        const run = (m * 0.5) % 20
        for (const way of [1, -1])
          for (let i = -1; i < tall / 20; i++) {
            const ty = -tall + i * 20 + (way > 0 ? run : 20 - run)
            if (ty < -tall || ty > -wide * 0.7) continue
            ink(
              c,
              poly([
                [way * wide, ty - 8],
                [way * (wide + 13), ty + way * 6],
                [way * wide, ty + 9],
              ]),
              '#e9ebf5',
              K,
              1.8,
            )
          }
        ink(c, bar, '#c4c9da', K, 3.4)
        const plate = new Path2D()
        plate.roundRect(-wide + 9, -tall, wide * 2 - 18, tall - 13, [0, 0, 14, 14])
        ink(c, plate, s.primary, K, 1.8)
        c.fillStyle = s.secondary
        c.fillRect(-wide + 12, -tall, 7, tall - 24)
        c.restore()
        if (m > start && out <= 0)
          for (let i = 0; i < 20; i++) {
            const e = -Math.PI * (0.12 + noise(i, Math.floor(m / 45) + seed) * 0.76),
              d = 46 + noise(i, m) * 130
            c.fillStyle = i % 3 ? s.secondary : i % 2 ? s.primary : '#fff'
            c.fill(
              blade(
                [
                  [x + Math.cos(e) * d * 0.35, y + Math.sin(e) * d * 0.35],
                  [x + Math.cos(e) * d, y + Math.sin(e) * d],
                ],
                (u) => 7 * (1 - u) + 1,
              ),
            )
          }
      },
    }
  },
  // Elastic gum joins the page to the cursor. Move, and it all comes with you.
  'hunter-x-hunter': (a) => {
    const { s, front: c, pointer, seed, hit } = a,
      marks = others(a),
      free = 3800
    const stuck = new Set<Piece>()
    byDistance(marks).forEach((p, i) =>
      a.at(80 + i * 42, () => {
        stuck.add(p)
        a.cue('pop', 0.5, 0.6 + noise(i, seed) * 0.7)
        kick(p, 200)
      }),
    )
    a.at(free, () => {
      stuck.clear()
      a.cue('boing', 1.2, 1)
      a.cue('snap', 0.8)
      a.shake(14)
      marks.forEach((p) => {
        p.to = rest()
        p.k = 170
        p.c = 6
      })
    })
    return {
      ms: free + 260,
      step(m) {
        if (m >= free) return
        const grip = span(m, 200, 700)
        for (const p of stuck) {
          p.k = 52
          p.c = 5
          const pull = (0.2 + noise(p.i, seed) * 0.16) * grip
          p.to.x = (pointer.x - p.x) * pull + (pointer.x - hit[0]) * 0.34 * grip
          p.to.y = (pointer.y - p.y) * pull + (pointer.y - hit[1]) * 0.34 * grip
          p.to.r = Math.max(-26, Math.min(26, p.v.x * 0.03))
        }
      },
      front(m) {
        const beat = Math.floor(m / 62)
        for (const p of stuck) {
          const [x, y] = now(p),
            d = Math.hypot(x - pointer.x, y - pointer.y),
            thin = Math.max(5, 25 - d * 0.034)
          const sag = Math.sin(m / 120 + p.i) * 13
          const line = Array.from({ length: 12 }, (_, i): XY => {
            const u = i / 11
            return [lerp(pointer.x, x, u), lerp(pointer.y, y, u) + Math.sin(u * Math.PI) * sag]
          })
          ink(
            c,
            blade(line, (u) => thin * (0.34 + 1.6 * (u - 0.5) ** 2)),
            '#ff5fc4',
            s.primary,
            2,
          )
          c.fillStyle = '#ffd7f1'
          c.fill(
            blade(
              line.map(([px, py]): XY => [px - 1.5, py - 2]),
              (u) => thin * 0.12 * (1 + u),
            ),
          )
          c.save()
          c.translate(x, y)
          ink(c, star(9, 21, 15, 0.7, p.i), '#ff5fc4', s.primary, 2)
          c.restore()
        }
        if (stuck.size) {
          c.translate(pointer.x, pointer.y)
          ink(c, star(12, 25, 25, 0.8, seed + (beat % 3)), '#ff5fc4', s.primary, 2.6)
          c.fillStyle = '#ffd7f1'
          c.beginPath()
          c.ellipse(-7, -8, 6, 4, -0.6, 0, tau)
          c.fill()
        }
      },
    }
  },
  // A transformation sequence, for everybody.
  'classic-anime': (a) => {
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
  },
  // Nothing. Nothing. Then there is no page.
  'one-punch-man': (a) => {
    const { s, front: c, hit, seed } = a,
      K = inkOf(s),
      punch = 820,
      home = 2050
    a.pieces.forEach((p) => {
      p.k = 60
      p.c = 14
      p.to.sx = p.to.sy = 0.965
    })
    a.at(punch, () => {
      a.flash()
      a.stop(190)
      a.shake(44)
      a.cue('boom', 1.8, 0.8)
      a.cue('thud', 1.4, 0.7)
      for (const p of others(a)) {
        const way = Math.atan2(p.y - hit[1], p.x - hit[0] + 60)
        p.k = 26
        p.c = 9
        p.to.x = Math.cos(way) * 1500
        p.to.y = Math.sin(way) * 420 - 120
        p.to.r = (noise(p.i, seed) - 0.5) * 900
        kick(p, 2600, way)
      }
    })
    a.at(punch + 520, () => others(a).forEach((p) => (p.opacity = 0)))
    const back = byDistance(others(a)),
      gap = Math.min(70, 700 / back.length)
    back.forEach((p, i) => {
      const when = home + i * gap
      a.at(when, () => {
        p.opacity = 1
        p.to = rest()
        p.p = { ...rest(), y: -(p.y + p.h) - 60, r: (noise(p.i, seed + 1) - 0.5) * 40 }
        p.v = { x: 0, y: 900, r: 0, sx: 0, sy: 0 }
        p.k = 190
        p.c = 17
      })
      a.at(when + 170, () => {
        p.v.sy = -2.6
        p.v.sx = 1.6
        a.cue('thud', 0.45, 1 + noise(p.i, seed) * 0.5)
        a.shake(4)
      })
    })
    return {
      ms: home + back.length * gap + 420,
      say: punch,
      front(m) {
        c.translate(hit[0], hit[1])
        // A very small fist, on its way.
        if (m < punch) {
          const k = span(m, punch - 260, 260) ** 3
          fist(c, 26 + k * 70, 0, 20 + k * 26, 0, s.secondary, K)
          return
        }
        const u = span(m, punch, 760)
        if (u < 1) {
          const wide = (1 - u) ** 1.3
          // One straight line through everything, to the horizon.
          const cone = Array.from({ length: 9 }, (_, i): XY => [lerp(40, 2200, (i / 8) * ease(u * 3)), 0])
          ink(
            c,
            blade(cone, (q) => (60 + 900 * q) * wide),
            s.primary,
            K,
            3,
          )
          c.fillStyle = '#fff'
          c.fill(blade(cone, (q) => (34 + 520 * q) * wide))
          c.fillStyle = K
          c.fill(
            wedges(46, [150 + 260 * u, 110 + 190 * u], [1500, 1000], 16 * (1 - u), seed + Math.floor(m / 62)),
          )
          for (let i = 0; i < 4; i++) {
            const k = span(m, punch + i * 60, 560)
            if (k <= 0 || k >= 1) continue
            const x = 120 + i * 190 + ease(k) * 420,
              y = 70 + ease(k) * (330 + i * 60),
              ring = new Path2D()
            ring.ellipse(x, 0, y * 0.3, y, 0, 0, tau)
            ring.ellipse(x, 0, y * 0.3 * (0.7 + k * 0.28), y * (0.84 + k * 0.15), 0, 0, tau)
            ink(c, ring, i % 2 ? s.primary : '#fff', K, 3)
          }
          fist(c, 130, 0, 92 * (1 - span(m, punch + 420, 300)), 0, s.secondary, K)
        }
        // What is left is a quiet round hole in the clouds.
        const calm = span(m, punch + 380, 420) * (1 - span(m, home + 100, 420))
        if (calm > 0.02)
          for (let i = 0; i < 26; i++) {
            const e = (i / 26) * tau + m / 5200
            puff(
              c,
              Math.cos(e) * (440 + noise(i, seed) * 80),
              Math.sin(e) * (250 + noise(i, seed + 1) * 50),
              (40 + noise(i, seed + 2) * 34) * calm,
              '#fff',
              '#ffe9ae',
              K,
              i,
            )
          }
      },
    }
  },
  // Time stops. He does not.
  jojo: (a) => {
    const { s, front: c, box, hit, seed } = a,
      K = inkOf(s),
      stop = 260,
      go = 2700,
      reach = Math.hypot(box.w, box.h)
    const marks = byDistance(others(a)),
      frozen = new Set<Piece>()
    // Everything is thrown into the air first, so it has somewhere to hang.
    a.cue('whoosh', 0.8)
    marks.forEach((p) => kick(p, 520, p.a - 0.5, (noise(p.i, seed) - 0.5) * 500))
    marks.forEach((p) =>
      a.at(stop + (p.d / reach) * 340, () => {
        frozen.add(p)
        p.to = { ...p.p }
        p.v = { x: 0, y: 0, r: 0, sx: 0, sy: 0 }
        p.k = 800
        p.c = 60
        p.filter = 'invert(1) grayscale(.75) contrast(1.15)'
      }),
    )
    a.at(stop, () => {
      a.cue('boom', 1, 0.5)
      a.cue('snap', 1.2, 0.6)
    })
    for (let i = 0; i < 5; i++) a.at(760 + i * 380, () => a.cue('snap', 0.7, i % 2 ? 0.9 : 1.2))
    const blows = Array.from({ length: 46 }, (_, i) => ({
      when: 900 + i * 36,
      p: marks[Math.floor(noise(i, seed + 2) * marks.length)],
      ox: noise(i, seed + 3) - 0.5,
      oy: noise(i, seed + 4) - 0.5,
      aim: noise(i, seed + 5) * tau,
    })).filter(({ p }) => p)
    blows.forEach(({ when }, i) => {
      if (i % 3 === 0) a.at(when, () => a.cue('thud', 0.4, 1.3 + noise(i, seed) * 0.5))
    })
    a.at(go, () => {
      a.flash()
      a.stop(150)
      a.shake(34)
      a.cue('boom', 1.5)
      // Every blow of the last two seconds lands at once.
      for (const p of marks) {
        frozen.delete(p)
        p.filter = ''
        p.to = rest()
        p.k = 90
        p.c = 8
        const hits = blows.filter((b) => b.p === p).length
        kick(p, 700 + hits * 420, p.a, (noise(p.i, seed + 6) - 0.5) * (500 + hits * 260))
      }
    })
    return {
      ms: go + 520,
      say: stop,
      front(m) {
        const open = span(m, stop, 420),
          shut = span(m, go - 260, 260)
        c.save()
        c.translate(hit[0], hit[1])
        if (open > 0 && open < 1) {
          const r = 40 + ease(open) * reach
          for (const [k, tone] of [
            [1, s.primary],
            [0.86, s.secondary],
            [0.72, '#fff'],
          ] as const)
            ink(c, crescent(r * k, r * k, 0, tau * 0.999, 40 * (1 - open) + 4, 0.1), tone, K, 2.4)
        }
        const clock = ease((m - stop - 60) / 240) * (1 - shut)
        if (clock > 0.03) {
          // The hands do not move.
          const R = 148 * clock
          const rim = sector(R * 0.86, R, 0, tau - 0.001)
          ink(c, rim, s.secondary, K, 3)
          for (let i = 0; i < 12; i++) {
            const e = (i / 12) * tau
            ink(
              c,
              blade(
                [
                  [Math.cos(e) * R * 0.68, Math.sin(e) * R * 0.68],
                  [Math.cos(e) * R * 0.82, Math.sin(e) * R * 0.82],
                ],
                () => (i % 3 ? 4 : 9),
              ),
              i % 3 ? '#fff' : s.primary,
              K,
              1.8,
            )
          }
          for (const [e, long, w] of [
            [-1.1, 0.46, 13],
            [-2.35, 0.64, 9],
          ])
            ink(
              c,
              blade(
                [
                  [0, 0],
                  [Math.cos(e) * R * long * 0.6, Math.sin(e) * R * long * 0.6],
                  [Math.cos(e) * R * long, Math.sin(e) * R * long],
                ],
                (u) => w * (1 - u * 0.75),
              ),
              '#fff',
              K,
              2,
            )
        }
        c.restore()
        for (const { when, p, ox, oy, aim } of blows) {
          const [px, py] = now(p),
            x = px + ox * p.w * 0.9,
            y = py + oy * p.h * 0.9
          if (m > when && m < go) {
            // Marks stay where they were made. They are waiting too.
            c.save()
            c.translate(x, y)
            ink(c, star(7, 17, 17, 0.42, when), '#fff', K, 1.8)
            c.restore()
          }
          if (!inside(m, when - 10, 130)) continue
          const k = span(m, when - 10, 130),
            d = 60 * (k < 0.5 ? 1 - k * 2 : (k - 0.5) * 2),
            tone = when % 72 ? '#ffd9a0' : '#d9b3ff'
          fist(c, x - Math.cos(aim) * (d + 26), y - Math.sin(aim) * (d + 26), 27, aim, tone, K, s.primary)
        }
        const bang = span(m, go - 10, 480)
        for (const p of marks.slice(0, 9)) {
          c.save()
          c.translate(p.x, p.y)
          blast(c, 170, 140, bang, seed + p.i, p.i % 2 ? s.primary : s.secondary, K, '#fff', 13)
          c.restore()
        }
      },
    }
  },
  // Understand it, take it apart, build it again. The ground helps.
  'fullmetal-alchemist': (a) => {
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
  },
  // Lifted on moonlight, dressed in ribbon, and set down exactly where it was.
  'sailor-moon': (a) => {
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
  },
}
