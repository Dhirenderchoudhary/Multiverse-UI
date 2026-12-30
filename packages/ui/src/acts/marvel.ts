import { GEMS } from '../gems'
import {
  blade,
  blast,
  crescent,
  ease,
  glow,
  ink,
  krackle,
  lerp,
  noise,
  poly,
  sector,
  star,
  strike,
  tau,
  type XY,
} from '../render/brush'
import { chain, flames, shield } from '../render/props'
import { byDistance, fit, inkOf, kick, now, others, rest, send, type Act, type Piece } from './stage'

const span = (m: number, from: number, long: number) => Math.min(1, Math.max(0, (m - from) / long))
const inside = (m: number, from: number, long: number) => m >= from && m < from + long

/** One of the six stones, cut like the ones in the gauntlet. */
function jewel(c: CanvasRenderingContext2D, i: number, color: string, line: string) {
  const { outline, top, facets } = GEMS[i]!
  c.scale(1.35, 1.35)
  ink(c, new Path2D(outline), color, line, 3)
  for (const { d, light } of facets) {
    c.fillStyle = light > 0 ? `rgb(255 255 255 / ${light * 0.62})` : `rgb(18 6 31 / ${-light * 0.5})`
    c.fill(new Path2D(d))
  }
  c.fillStyle = '#ffffff50'
  c.fill(new Path2D(top))
}
export const marvel: Record<string, Act> = {
  // Repulsors pick off every element, nearest first.
  'arc-reactor': (a) => {
    const { s, front: c, hit, seed } = a,
      K = inkOf(s),
      marks = byDistance(others(a)),
      gap = Math.min(95, 900 / marks.length)
    a.cue('rise', 0.5, 1.6)
    const shots = marks.map((p, i) => ({ p, when: 330 + i * gap }))
    for (const { p, when } of shots)
      a.at(when, () => {
        kick(p, 1250, p.a, noise(p.i, seed) > 0.5 ? 260 : -260)
        p.filter = 'brightness(1.5) saturate(1.6)'
        a.shake(6)
        a.cue('beam', 0.75, 0.85 + noise(p.i, seed) * 0.5)
        a.at(when + 130, () => (p.filter = ''))
      })
    const end = 330 + marks.length * gap
    a.at(end + 60, () => {
      a.flash()
      a.stop(70)
      a.shake(20)
      a.cue('boom', 1)
      marks.forEach((p) => kick(p, 900, p.a, 90))
    })
    return {
      ms: end + 480,
      front(m) {
        c.translate(hit[0], hit[1])
        const spin = m * 0.006,
          size = 30 * ease(m / 260) * (1 - span(m, end + 200, 200))
        if (size > 1) {
          for (let i = 0; i < 6; i++)
            ink(
              c,
              sector(size * 1.2, size * 1.8, spin + (i * tau) / 6, spin + (i * tau) / 6 + 0.7),
              s.primary,
              K,
              2,
            )
          ink(c, star(12, size, size, 0.8, seed), '#dffbff', K, 2)
        }
        for (const { p, when } of shots) {
          if (!inside(m, when - 20, 190)) continue
          const [x, y] = now(p),
            k = span(m, when - 20, 190),
            wide = 26 * (1 - k)
          const line: XY[] = [
            [0, 0],
            [x - hit[0], y - hit[1]],
          ]
          ink(
            c,
            blade(line, (u) => wide * (0.5 + u * 0.6)),
            s.secondary,
            K,
            2.4,
          )
          c.fillStyle = '#f3feff'
          c.fill(blade(line, (u) => wide * 0.5 * (0.5 + u * 0.6)))
          c.save()
          c.translate(x - hit[0], y - hit[1])
          blast(c, 84, 74, k, seed + p.i, s.secondary, K, '#f3feff', 11)
          c.restore()
        }
        blast(c, 560, 430, span(m, end + 60, 420), seed, s.primary, K, '#dffbff', 22)
      },
    }
  },
  // One bolt from the sky, then it jumps from element to element.
  'thunder-god': (a) => {
    const { s, front: c, hit, box, seed } = a
    const left = others(a),
      chain: Piece[] = []
    let at: XY = hit
    while (left.length) {
      left.sort((p, q) => Math.hypot(p.x - at[0], p.y - at[1]) - Math.hypot(q.x - at[0], q.y - at[1]))
      const next = left.shift()!
      chain.push(next)
      at = [next.x, next.y]
    }
    const gap = Math.min(110, 900 / chain.length),
      alive = new Set<Piece>()
    a.at(170, () => {
      a.flash()
      a.stop(80)
      a.shake(26)
      a.cue('boom', 1.1)
      a.cue('zap', 1)
      if (a.hero) kick(a.hero, 900, Math.PI / 2)
    })
    chain.forEach((p, i) => {
      const when = 270 + i * gap
      a.at(when, () => {
        alive.add(p)
        p.filter = 'brightness(1.7) contrast(1.4)'
        a.shake(7)
        a.cue('zap', 0.7, 0.8 + (i % 5) * 0.14)
      })
      a.at(when + 330, () => {
        alive.delete(p)
        p.filter = ''
      })
    })
    return {
      ms: 270 + chain.length * gap + 400,
      say: 170,
      step() {
        for (const p of alive) {
          p.p.x = (Math.random() - 0.5) * 16
          p.p.y = (Math.random() - 0.5) * 12
          p.p.r = (Math.random() - 0.5) * 7
        }
      },
      front(m) {
        const beat = seed + Math.floor(m / 45),
          tone: [string, string, string] = [inkOf(s), s.primary, '#eaffff']
        if (inside(m, 110, 330)) {
          const w = 46 * (1 - span(m, 170, 270))
          strike(c, [hit[0] + 90, Math.min(-20, box.y - 80)], hit, w, beat, tone, 9)
          strike(
            c,
            [hit[0] - 60, Math.min(-20, box.y - 80)],
            [hit[0] - 10, hit[1]],
            w * 0.45,
            beat + 3,
            tone,
            8,
          )
          c.save()
          c.translate(hit[0], hit[1])
          blast(c, 330, 230, span(m, 150, 290), seed, s.secondary, inkOf(s), '#fff', 16)
          c.restore()
        }
        chain.forEach((p, i) => {
          const when = 270 + i * gap
          if (!inside(m, when, 340)) return
          const from: XY = i ? now(chain[i - 1]) : hit,
            w = 17 * (1 - span(m, when, 340) ** 2)
          strike(c, from, now(p), w, beat + i, tone, 7)
          for (let j = 0; j < 3; j++) {
            const e = noise(j, beat + i) * tau
            strike(
              c,
              now(p),
              [p.x + Math.cos(e) * (p.w * 0.5 + 40), p.y + Math.sin(e) * (p.h * 0.5 + 34)],
              w * 0.5,
              beat + j,
              tone,
              4,
            )
          }
        })
      },
    }
  },
  // Half of everything, chosen at random.
  'cosmic-infinity': (a) => {
    const { s, front: c, back, hit, seed } = a
    const pool = others(a).sort(() => Math.random() - 0.5),
      lost = pool.slice(0, Math.max(1, Math.min(6, Math.ceil(pool.length / 2)))),
      stones = ['#a24bff', '#3f7bff', '#ff3f3f', '#ff9a1f', '#4be37a', '#ffd83a']
    a.cue('rise', 0.6, 0.8)
    a.pieces.forEach((p) => {
      p.to.sx = p.to.sy = 0.97
    })
    a.at(700, () => {
      a.flash()
      a.cue('snap', 1.7)
      a.stop(420)
    })
    a.at(760, () => {
      a.pieces.forEach((p) => (p.to.sx = p.to.sy = 1))
      a.cue('dust', 1.3)
      lost.forEach((p, i) => a.dust(p, i * 130))
    })
    a.at(3500, () => {
      a.cue('rise', 0.8, 1.5)
      a.undust()
    })
    a.at(4500, () => {
      a.cue('clang', 0.5, 1.3)
      lost.forEach((p) => {
        p.v.sx = p.v.sy = 2.4
      })
    })
    return {
      ms: 4700,
      say: 700,
      back() {
        back.translate(hit[0], hit[1])
        glow(back, 420, 300, s.primary, 0.35)
      },
      front(m) {
        c.translate(hit[0], hit[1])
        const open = ease(m / 420),
          shut = span(m, 700, 160),
          r = lerp(74, 8, shut) * open
        if (shut < 1)
          stones.forEach((color, i) => {
            const e = (i / 6) * tau + m * 0.004
            const x = Math.cos(e) * r * 1.35,
              y = Math.sin(e) * r
            c.save()
            c.translate(x, y)
            jewel(c, i, color, inkOf(s))
            c.restore()
          })
        const ring = span(m, 700, 520)
        if (ring > 0 && ring < 1) {
          const R = 60 + 720 * ease(ring)
          krackle(c, R, R * 0.7, 26, seed, inkOf(s), 1.6 * (1 - ring))
          krackle(c, R * 0.9, R * 0.62, 20, seed + 2, s.secondary, 1.1 * (1 - ring))
        }
        const rewind = span(m, 3500, 900)
        if (rewind > 0 && rewind < 1)
          for (let i = 0; i < 3; i++) {
            const R = (1 - rewind) * (260 + i * 90) + 40
            ink(
              c,
              crescent(R * 1.3, R, m * -0.009 + i * 2, m * -0.009 + i * 2 + 2.6, 15),
              stones[4],
              inkOf(s),
              2,
            )
          }
      },
    }
  },
  // Webs land on every element, then one good yank.
  'web-slinger': (a) => {
    const { s, front: c, hit, seed } = a,
      K = inkOf(s),
      marks = byDistance(others(a)),
      gap = Math.min(70, 560 / marks.length),
      pull = 260 + marks.length * gap,
      let_go = pull + 620
    const stuck = new Set<Piece>()
    marks.forEach((p, i) =>
      a.at(140 + i * gap, () => {
        stuck.add(p)
        kick(p, 260)
        a.cue('whoosh', 0.55, 1.5 + noise(i, seed) * 0.7)
      }),
    )
    a.at(pull, () => {
      a.cue('whoosh', 1.2, 0.8)
      a.shake(9)
      marks.forEach((p) => {
        p.k = 260
        p.c = 17
        const keep = 0.34 + noise(p.i, seed) * 0.12
        send(p, lerp(hit[0], p.x, keep), lerp(hit[1], p.y, keep))
        p.to.r = (noise(p.i, seed + 1) - 0.5) * 50
        p.to.sx = p.to.sy = 0.82
      })
    })
    a.at(let_go, () => {
      stuck.clear()
      a.cue('boing', 0.9)
      a.shake(12)
      marks.forEach((p) => {
        p.k = 150
        p.c = 7
        p.to.x = p.to.y = p.to.r = 0
        p.to.sx = p.to.sy = 1
      })
    })
    const thread = (from: XY, to: XY, sag: number, w: number) => {
      const mid: XY = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + sag],
        path = new Path2D(`M${from}Q${mid} ${to}`)
      c.lineCap = 'round'
      c.strokeStyle = K
      c.lineWidth = w + 3
      c.stroke(path)
      c.strokeStyle = '#fff'
      c.lineWidth = w
      c.stroke(path)
    }
    return {
      ms: let_go + 200,
      say: pull,
      front(m) {
        marks.forEach((p, i) => {
          const when = 140 + i * gap - 80,
            k = span(m, when, 80)
          if (k <= 0 || m > let_go) return
          const [x, y] = now(p),
            slack = m < pull ? 26 * (1 - span(m, when, 260)) : 0
          thread(hit, [lerp(hit[0], x, k), lerp(hit[1], y, k)], slack, 3.4)
          if (!stuck.has(p)) return
          // A little web grips the element.
          const reach = Math.min(46, p.h * 0.6)
          for (let j = 0; j < 7; j++) {
            const e = (j / 7) * tau + noise(p.i, seed)
            const far = reach * (0.7 + noise(j, p.i) * 0.5)
            thread([x, y], [x + Math.cos(e) * far * 1.3, y + Math.sin(e) * far], 0, 1.8)
          }
          c.strokeStyle = '#fff'
          c.lineWidth = 2
          for (const q of [0.4, 0.75]) {
            c.beginPath()
            c.ellipse(x, y, reach * q * 1.2, reach * q, 0, 0, tau)
            c.stroke()
          }
        })
      },
    }
  },
  // Every element falls through a ring of sparks and out of another one above.
  'mystic-portal': (a) => {
    const { s, front: c, seed } = a,
      marks = byDistance(a.pieces),
      gap = Math.min(80, 480 / marks.length)
    const trips = marks.map((p, i) => ({ p, when: 180 + i * gap }))
    a.cue('portal', 1)
    for (const { p, when } of trips) {
      p.c = 24
      a.at(when + 190, () => a.cue('whoosh', 0.4, 0.8 + noise(p.i, seed)))
      a.at(when + 830, () => {
        p.clip = ''
        p.p.y = 0
        p.v.y = 620
        p.v.sy = -3.4
        p.v.sx = 1.6
        p.k = 330
        p.c = 14
        a.shake(6)
        a.cue('thud', 0.55, 1 + noise(p.i, seed) * 0.4)
      })
    }
    const ring = (x: number, y: number, rx: number, open: number, m: number) => {
      if (open <= 0) return
      const ry = 19 * open,
        K = inkOf(s)
      c.save()
      c.translate(x, y)
      const mouth = new Path2D()
      mouth.ellipse(0, 0, rx * open, ry, 0, 0, tau)
      for (let i = 0; i < 22; i++) {
        const e = (i / 22) * tau + m * 0.011,
          px = Math.cos(e) * rx * open,
          py = Math.sin(e) * ry,
          len = 14 + noise(i, seed + Math.floor(m / 34)) * 26
        const tip: XY = [px - Math.sin(e) * len, py + Math.cos(e) * len * 0.55 - noise(i, m) * 9]
        ink(
          c,
          blade([[px, py], tip], (u) => 9 * (1 - u)),
          i % 3 ? '#ff8a12' : '#fff2c0',
          K,
          1.4,
        )
      }
      // Another sky shows through the ring.
      const sky = c.createLinearGradient(0, -ry, 0, ry)
      sky.addColorStop(0, '#2b1a7a')
      sky.addColorStop(1, '#b14bff')
      c.lineWidth = 12
      c.strokeStyle = K
      c.stroke(mouth)
      c.lineWidth = 8
      c.strokeStyle = '#ff8a12'
      c.stroke(mouth)
      c.fillStyle = sky
      c.fill(mouth)
      c.lineWidth = 2.6
      c.strokeStyle = '#fff2c0'
      c.stroke(mouth)
      c.restore()
    }
    return {
      ms: 180 + marks.length * gap + 1000,
      step(m) {
        for (const { p, when } of trips) {
          const k = p.w / (p.el.offsetWidth || p.w),
            h = (p.h + 26) / k
          if (inside(m, when + 170, 320)) {
            const drop = span(m, when + 170, 320) ** 2
            p.p.y = p.to.y = drop * h * k
            p.v.y = 0
            p.clip = `inset(-30px -30px ${drop * h - 12}px -30px)`
          } else if (inside(m, when + 490, 170)) {
            p.clip = 'inset(100%)'
          } else if (inside(m, when + 660, 170)) {
            const drop = 1 - span(m, when + 660, 170)
            p.p.y = -drop * h * k
            p.to.y = p.v.y = 0
            p.clip = `inset(${drop * h - 12}px -30px -30px -30px)`
          }
        }
      },
      front(m) {
        for (const { p, when } of trips) {
          const rx = p.w * 0.5 + 16
          ring(p.x, p.y + p.h / 2 + 12, rx, ease(span(m, when, 170)) * (1 - span(m, when + 500, 120)), m)
          ring(
            p.x,
            p.y - p.h / 2 - 12,
            rx,
            ease(span(m, when + 520, 120)) * (1 - span(m, when + 850, 140)),
            m,
          )
        }
      },
    }
  },
  // A ground slam. The floor cracks and everything lands crooked.
  'gamma-rage': (a) => {
    const { s, front: c, back, hit, box, seed } = a,
      K = inkOf(s)
    if (a.hero) {
      a.hero.to.y = -58
      a.hero.to.sx = 1.12
      a.hero.to.sy = 1.12
      a.hero.k = 340
    }
    a.cue('rise', 0.5, 1.8)
    a.at(330, () => {
      a.flash()
      a.stop(110)
      a.shake(38)
      a.cue('boom', 1.5, 0.8)
      if (a.hero) {
        a.hero.to = { x: 0, y: 14, r: 0, sx: 1.2, sy: 0.72 }
        a.hero.p.y = 10
        a.hero.v.y = 500
      }
    })
    for (const p of others(a))
      a.at(340 + p.d * 0.42, () => {
        p.k = 120
        p.c = 9
        p.v.y = -Math.max(420, 1500 - p.d * 1.1)
        p.v.r = (noise(p.i, seed) - 0.5) * 620
        p.to.r = (noise(p.i, seed + 2) - 0.5) * 22
        p.to.y = 9 + noise(p.i, seed + 4) * 14
        a.cue('thud', 0.35, 0.7 + noise(p.i, seed) * 0.5)
      })
    a.at(1750, () => a.cue('clang', 0.35, 0.7))
    const reach = Math.hypot(box.w, box.h) * 0.62
    const cracks = Array.from({ length: 11 }, (_, i) => {
      const e = (i / 11) * tau + noise(i, seed) * 0.5
      return Array.from({ length: 9 }, (_, j): XY => {
        const d = (j / 8) * reach * (0.55 + noise(i, seed + 1) * 0.45),
          bend = (noise(i * 9 + j, seed) - 0.5) * 0.5
        return [Math.cos(e + bend) * d, Math.sin(e + bend) * d * 0.8]
      })
    })
    return {
      ms: 1750,
      say: 330,
      back(m) {
        if (m < 330) return
        back.translate(hit[0], hit[1])
        const grow = ease(span(m, 330, 200)),
          close = 1 - span(m, 1400, 340)
        for (const line of cracks) {
          const part = line.slice(0, Math.max(2, Math.ceil(line.length * grow)))
          ink(
            back,
            blade(part, (u) => 17 * (1 - u) * close + 0.6),
            K,
            K,
            1,
          )
          back.fillStyle = s.primary
          back.fill(blade(part, (u) => 6 * (1 - u) * close))
        }
      },
      front(m) {
        const k = span(m, 330, 420)
        if (k <= 0 || k >= 1) return
        c.translate(hit[0], hit[1])
        const r = 70 + 300 * ease(k)
        blast(c, 520, 300, k, seed, s.secondary, K, '#f6ffd8', 20)
        for (let i = 0; i < 12; i++) {
          const e = noise(i, seed) * tau,
            d = r * (0.6 + noise(i, seed + 3)),
            q = (10 + noise(i, seed + 4) * 18) * (1 - k)
          const x = Math.cos(e) * d * 1.3,
            y = Math.sin(e) * d * 0.7 - 230 * k * (1 - k) * 2
          c.save()
          c.translate(x, y)
          c.rotate(m * 0.01 + i)
          ink(c, star(5, q, q, 0.8, i), i % 2 ? '#8b8577' : s.primary, K, 2.4)
          c.restore()
        }
      },
    }
  },
  // Takes the blow in, holds it, and gives it all back.
  vibranium: (a) => {
    const { s, front: c, back, hit, seed, box } = a,
      far = Math.hypot(box.w, box.h) * 0.75
    a.cue('rise', 0.8, 0.9)
    for (const p of others(a)) {
      send(p, lerp(p.x, hit[0], 0.13), lerp(p.y, hit[1], 0.13))
      p.to.sx = p.to.sy = 0.9
      p.k = 60
      p.filter = 'saturate(.35) brightness(.86)'
    }
    a.at(960, () => {
      a.flash()
      a.stop(120)
      a.shake(26)
      a.cue('clang', 1.3, 0.6)
      a.cue('boom', 0.9)
    })
    for (const p of others(a))
      a.at(970 + p.d * 0.62, () => {
        p.filter = ''
        p.to = { x: 0, y: 0, r: 0, sx: 1, sy: 1 }
        p.k = 190
        p.c = 9
        kick(p, 1700, p.a, (noise(p.i, seed) - 0.5) * 300)
        p.v.sx = p.v.sy = 5
        a.cue('clang', 0.25, 1.2 + noise(p.i, seed))
      })
    const hex = (x: number, y: number, r: number) =>
      poly(
        Array.from({ length: 6 }, (_, i): XY => [
          x + Math.cos((i * tau) / 6) * r,
          y + Math.sin((i * tau) / 6) * r,
        ]),
      )
    return {
      ms: 1800,
      say: 960,
      back(m) {
        const load = span(m, 0, 950),
          wave = m > 960 ? span(m, 960, 760) * far : 0,
          size = 25
        let row = 0
        for (let x = box.x; x < box.x + box.w + size; x += size * 1.5, row++)
          for (let y = box.y + (row % 2) * size * 0.87; y < box.y + box.h + size; y += size * 1.73) {
            const d = Math.hypot(x - hit[0], y - hit[1])
            const lit = wave ? 1 - Math.abs(d - wave) / 130 : load * 1.1 - d / far
            if (lit <= 0.04) continue
            back.globalAlpha = Math.min(1, lit * 1.2)
            back.fillStyle = noise(row, y) > 0.6 ? s.secondary : s.primary
            back.fill(hex(x, y, size * 0.9 * Math.min(1, 0.4 + lit)))
          }
      },
      front(m) {
        c.translate(hit[0], hit[1])
        if (m < 960) {
          const k = span(m, 0, 950)
          for (let i = 0; i < 4; i++) {
            const r = (1 - ((m / 420 + i / 4) % 1)) * 210 + 40
            ink(c, crescent(r * 1.3, r, i * 1.6, i * 1.6 + 2, 9 * k), s.secondary, inkOf(s), 1.6)
          }
        } else {
          const k = span(m, 960, 760),
            r = k * far
          ink(c, crescent(r, r * 0.82, 0, tau * 0.999, 30 * (1 - k), 0.12), '#fff', s.primary, 5 * (1 - k))
        }
      },
    }
  },
  // Elements trade places in mid air while reality looks away.
  'chaos-magic': (a) => {
    const { s, front: c, seed, back, box } = a,
      marks = a.pieces
    const order = marks.map((_, i) => i).sort(() => Math.random() - 0.5),
      place = new Map(order.map((i, at) => [marks[i], at]))
    a.cue('portal', 1, 0.8)
    const shift = (by: number) => {
      a.cue('whoosh', 0.7, 0.7 + by * 0.2)
      for (const p of marks) {
        const next = marks[order[(place.get(p)! + by) % order.length]]
        p.k = 46
        p.c = 8.5
        send(p, fit(next.x, p, box), next.y)
        p.to.r = (noise(p.i, seed + by) - 0.5) * 36
        p.to.sx = p.to.sy = 0.9
        p.filter = `hue-rotate(${by * 70}deg)`
      }
    }
    marks.forEach((p) => {
      p.to.y = -20 - noise(p.i, seed) * 22
      p.to.r = (noise(p.i, seed) - 0.5) * 22
      p.k = 70
    })
    a.at(420, () => shift(1))
    a.at(1120, () => shift(2))
    a.at(1820, () => shift(3))
    a.at(2520, () => {
      a.flash()
      a.shake(12)
      a.cue('snap', 1)
      marks.forEach((p) => {
        p.k = 240
        p.c = 14
        p.to = { x: 0, y: 0, r: 0, sx: 1, sy: 1 }
        p.filter = ''
      })
    })
    return {
      ms: 2700,
      step(m) {
        for (const p of marks) if (m < 2520) p.p.y += Math.sin(m / 190 + p.i) * 0.7
      },
      back(m) {
        const open = ease(span(m, 0, 420)) * (1 - span(m, 2450, 200)),
          r = Math.min(box.w, box.h) * 0.52 * open
        if (r < 4) return
        back.translate(box.x + box.w / 2, box.y + box.h / 2)
        back.rotate(m * 0.0009)
        back.strokeStyle = s.primary
        back.lineWidth = 7
        back.beginPath()
        back.arc(0, 0, r, 0, tau)
        back.stroke()
        back.lineWidth = 3
        back.beginPath()
        back.arc(0, 0, r * 0.86, 0, tau)
        for (let i = 0; i <= 7; i++) {
          const e = ((i * 3) / 7) * tau
          if (i) back.lineTo(Math.cos(e) * r * 0.86, Math.sin(e) * r * 0.86)
          else back.moveTo(r * 0.86, 0)
        }
        back.stroke()
      },
      front(m) {
        const fade = 1 - span(m, 2450, 250)
        for (const p of marks) {
          const [x, y] = now(p)
          c.save()
          c.translate(x, y)
          for (let i = 0; i < 2; i++) {
            const e = m * 0.0062 + i * Math.PI + p.i
            ink(
              c,
              crescent(p.w * 0.5 + 12, p.h * 0.5 + 12, e, e + 1.25, 13 * fade),
              i === 1 ? s.secondary : s.primary,
              '#3d0014',
              1.6,
            )
          }
          c.restore()
        }
      },
    }
  },
  // Something black and wet covers everything, breathes, and lets go.
  symbiote: (a) => {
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
  },
  // One throw. It finds every element by itself and comes home.
  'star-shield': (a) => {
    const { s, front: c, hit, seed } = a,
      K = inkOf(s)
    const left = others(a),
      marks: Piece[] = []
    let at: XY = hit
    while (left.length && marks.length < 13) {
      // A good ricochet crosses the page. The nearest neighbour would only look like a rattle.
      left.sort(
        (p, q) =>
          Math.abs(Math.hypot(p.x - at[0], p.y - at[1]) - 320) -
          Math.abs(Math.hypot(q.x - at[0], q.y - at[1]) - 320),
      )
      const next = left.shift()!
      marks.push(next)
      at = [next.x, next.y]
    }
    const gap = Math.max(95, Math.min(170, 1500 / marks.length)),
      first = 360,
      home = first + (marks.length + 1) * gap
    const stops: XY[] = [hit, ...marks.map((p): XY => [p.x, p.y]), hit]
    a.cue('rise', 0.5, 1.5)
    a.at(first, () => {
      a.cue('whoosh', 1, 1.3)
      a.shake(6)
    })
    marks.forEach((p, i) =>
      a.at(first + (i + 1) * gap, () => {
        const way = Math.atan2(stops[i + 1][1] - stops[i][1], stops[i + 1][0] - stops[i][0])
        kick(p, 1150, way, noise(i, seed) > 0.5 ? 420 : -420)
        a.cue('clang', 0.7, 1 + i * 0.06)
        a.shake(6)
      }),
    )
    a.at(home, () => {
      a.stop(70)
      a.shake(16)
      a.cue('thud', 1.1)
      a.cue('clang', 0.8, 0.8)
      if (a.hero) kick(a.hero, 700, Math.PI / 2)
    })
    return {
      ms: home + 420,
      say: first + gap,
      front(m) {
        const leg = Math.min(marks.length + 1, Math.max(0, (m - first) / gap)),
          i = Math.min(marks.length, Math.floor(leg)),
          k = leg - i
        const pos = (n: number, u: number): XY => [
          lerp(stops[n][0], stops[n + 1][0], u),
          lerp(stops[n][1], stops[n + 1][1], u),
        ]
        const [x, y] = pos(i, k),
          size = 46 * ease(m / 260) * (1 - span(m, home + 160, 200))
        if (leg > 0 && m < home) {
          // The streak it leaves bends at every wall.
          for (const [back, tone] of [
            [1, s.primary],
            [0, s.secondary],
          ] as const) {
            const n = i - back
            if (n < 0) continue
            ink(
              c,
              blade(
                [pos(n, back ? k * 0.8 : 0), pos(n, back ? 1 : k)],
                (u) => (back ? 26 * (1 - k) : 54) * u + 2,
              ),
              tone,
              K,
              2,
            )
          }
        }
        marks.forEach((_, j) => {
          const u = span(m, first + (j + 1) * gap - 10, 260)
          if (u <= 0 || u >= 1) return
          c.save()
          c.translate(stops[j + 1][0], stops[j + 1][1])
          blast(c, 96, 84, u, seed + j, '#ffe14a', K, '#fff', 11)
          c.restore()
        })
        shield(c, x, y, size, m * 0.05, [s.secondary, s.primary], K)
        c.translate(hit[0], hit[1])
        const wave = span(m, home, 380)
        for (const [d, tone] of [
          [1, s.secondary],
          [0.8, '#fff'],
          [0.6, s.primary],
        ] as const)
          if (wave > 0 && wave < 1)
            ink(
              c,
              crescent(
                70 + 460 * d * ease(wave),
                50 + 330 * d * ease(wave),
                0,
                tau * 0.999,
                38 * (1 - wave),
                0.1,
              ),
              tone,
              K,
              2.4,
            )
      },
    }
  },
  // Three swipes. The first one opens the page, the other two make sure.
  'adamantium-claws': (a) => {
    const { s, front: c, hit, box, seed } = a,
      K = inkOf(s),
      far = Math.hypot(box.w, box.h) * 0.62
    const swipes = [
      { when: 260, angle: -0.55 },
      { when: 640, angle: 0.5 },
      { when: 1000, angle: -0.95 },
    ]
    const shut = 1750
    swipes.forEach(({ when, angle }, i) =>
      a.at(when, () => {
        const nx = -Math.sin(angle),
          ny = Math.cos(angle)
        a.cue('slash', 1.1, 1 + i * 0.12)
        a.shake(i > 1 ? 22 : 12)
        if (i > 1) {
          a.flash()
          a.stop(80)
        }
        for (const p of a.pieces) {
          const way = (p.x - hit[0]) * nx + (p.y - hit[1]) * ny > 0 ? 1 : -1,
            halves = i ? undefined : a.cut(p, hit, angle)
          if (halves)
            halves.forEach((q, j) => {
              q.k = 170
              q.c = 17
              q.to.x = nx * 26 * (j ? 1 : -1) + Math.cos(angle) * 14 * (j ? 1 : -1)
              q.to.y = ny * 26 * (j ? 1 : -1) + Math.sin(angle) * 14 * (j ? 1 : -1)
              q.to.r = j ? 3 : -3
            })
          else kick(p, 620, Math.atan2(ny * way, nx * way), (noise(p.i, seed + i) - 0.5) * 500)
        }
        if (i) a.ghosts().forEach((q) => kick(q, 420, angle, (noise(q.i, seed + i) - 0.5) * 300))
      }),
    )
    a.at(shut, () => {
      a.cue('clang', 0.7, 1.4)
      a.ghosts().forEach((q) => {
        q.to = rest()
        q.k = 420
        q.c = 32
      })
    })
    a.at(shut + 300, () => a.pieces.forEach(a.mend))
    return {
      ms: shut + 340,
      say: 260,
      front(m) {
        c.translate(hit[0], hit[1])
        for (const { when, angle } of swipes) {
          const head = ease((m - when + 60) / 150),
            heal = span(m, when + 330, 420) ** 1.4
          if (m < when - 60 || heal >= 1) continue
          c.save()
          c.rotate(angle)
          for (let j = -1; j < 2; j++) {
            const long = far * (1 - Math.abs(j) * 0.12)
            const cut = Array.from({ length: 21 }, (_, i): XY => {
              const u = lerp(heal * 0.4, head, i / 20)
              return [
                lerp(-long, long, u),
                j * 54 - Math.sin(u * Math.PI) * 26 + (noise(i, seed + j) - 0.5) * 5,
              ]
            })
            const wide = (k: number) => (u: number) => k * Math.sin(Math.PI * u) ** 0.7 * (1 - heal)
            // Torn paper: a pale edge, then nothing behind it.
            ink(c, blade(cut, wide(34)), '#fffdf4', K, 2.6)
            c.fillStyle = j ? s.primary : s.secondary
            c.fill(blade(cut, wide(23)))
            c.fillStyle = K
            c.fill(blade(cut, wide(15)))
          }
          if (head < 1) {
            c.translate(lerp(-far, far, head), 0)
            blast(c, 130, 150, 0.2, seed, '#fff', K, s.secondary, 13)
          }
          c.restore()
        }
      },
    }
  },
  // Everything goes down to ant size and gets in line. One of them comes back wrong.
  'quantum-shrink': (a) => {
    const { s, front: c, hit, box, seed } = a,
      K = inkOf(s),
      line = byDistance(a.pieces),
      giant = [...others(a)].sort((p, q) => Math.abs(p.w - 190) - Math.abs(q.w - 190))[0] ?? a.pieces[0]
    const grow = 2350,
      done = grow + 720,
      rx = Math.min(330, box.w * 0.34),
      ry = Math.min(150, box.h * 0.3)
    const cx = Math.max(box.x + rx + 40, Math.min(box.x + box.w - rx - 40, hit[0])),
      cy = Math.max(box.y + ry + 40, Math.min(box.y + box.h - ry - 40, hit[1]))
    const track = (k: number): XY => {
      const e = k * tau
      return [
        cx + Math.cos(e) * rx * (1 + Math.sin(e * 3) * 0.14),
        cy + Math.sin(e) * ry * (1 + Math.cos(e * 2) * 0.2),
      ]
    }
    a.cue('boing', 0.9, 0.6)
    line.forEach((p, i) =>
      a.at(60 + i * 26, () => {
        p.k = 120
        p.c = 15
        p.to.sx = p.to.sy = Math.max(0.07, Math.min(0.4, 52 / p.w))
        a.cue('pop', 0.4, 1.9 - i * 0.03)
      }),
    )
    a.at(grow, () => {
      a.cue('boom', 1.2, 0.8)
      a.cue('boing', 1, 0.5)
      a.shake(24)
      a.flash()
      giant.k = 200
      giant.c = 11
      giant.to.sx = giant.to.sy = Math.min(4.5, Math.max(1.6, 620 / giant.w))
      giant.to.r = -5
      giant.el.style.zIndex = '9'
      send(giant, cx, cy)
      for (const p of line) if (p !== giant) kick(p, 900, Math.atan2(p.y + p.p.y - cy, p.x + p.p.x - cx), 300)
    })
    a.at(done, () => {
      a.cue('boing', 0.9)
      for (const p of line) {
        p.to = rest()
        p.k = 190
        p.c = 11
      }
    })
    return {
      ms: done + 200,
      say: grow,
      step(m) {
        if (m < 480 || m > grow) return
        line.forEach((p, i) => {
          send(p, ...track(i / line.length + (m - 480) * 0.00016))
          // They waddle.
          p.to.r = Math.sin(m / 55 + i * 2) * 13
        })
      },
      front(m) {
        // The room falls away around them.
        const zoom = span(m, 0, 700)
        if (zoom < 1)
          for (let i = 0; i < 7; i++) {
            const d = 1 - ((i / 7 + zoom * 1.6) % 1),
              fat = 20 * d * (1 - zoom)
            if (fat < 1.4) continue
            const frame = new Path2D(),
              gw = 60 + d * box.w * 0.6,
              gh = 40 + d * box.h * 0.6
            frame.roundRect(hit[0] - gw, hit[1] - gh, gw * 2, gh * 2, 24)
            frame.roundRect(hit[0] - gw + fat, hit[1] - gh + fat, (gw - fat) * 2, (gh - fat) * 2, 18)
            ink(c, frame, [s.primary, '#fff', s.secondary][i % 3], K, 2)
          }
        if (inside(m, 480, grow - 480)) {
          // Crumbs, so they have a reason to walk.
          c.fillStyle = K
          for (let i = 0; i < 48; i++) {
            const [x, y] = track(i / 48)
            c.fillRect(x + (noise(i, seed) - 0.5) * 16, y + 18 + (noise(i, seed + 1) - 0.5) * 8, 3, 3)
          }
        }
        c.translate(cx, cy)
        blast(c, 620, 430, span(m, grow - 10, 460), seed, s.secondary, K, '#fff', 22)
      },
    }
  },
  // The chain finds them one by one, and whatever it touches burns.
  'hellfire-rider': (a) => {
    const { s, front: c, back, box, hit, seed } = a,
      K = inkOf(s),
      marks = byDistance(others(a)),
      gap = Math.min(120, 1200 / marks.length),
      out = 300 + marks.length * gap + 700
    const lit = new Set<Piece>(),
      tones = ['#c01804', s.primary, s.secondary, '#fff3c0']
    a.cue('rise', 0.7, 0.6)
    marks.forEach((p, i) => {
      const when = 300 + i * gap
      a.at(when, () => {
        lit.add(p)
        p.filter = 'sepia(.7) saturate(3) hue-rotate(-18deg) brightness(1.08)'
        // Yanked toward the rider, and turned over on the way.
        kick(p, 820, p.a + Math.PI, noise(i, seed) > 0.5 ? 340 : -340)
        a.shake(6)
        a.cue('clang', 0.45, 0.7 + noise(i, seed) * 0.4)
        a.cue('dust', 0.4, 1.4)
      })
    })
    a.at(out, () => {
      a.flash()
      a.stop(70)
      a.shake(24)
      a.cue('boom', 1.2, 0.9)
      for (const p of a.pieces) {
        p.filter = ''
        kick(p, 780, p === a.hero ? -Math.PI / 2 : p.a - 0.4, 200)
      }
      lit.clear()
    })
    return {
      ms: out + 460,
      say: 300,
      step(m) {
        for (const p of lit) p.p.r += Math.sin(m / 24 + p.i) * 0.5
      },
      back(m) {
        const up = ease(m / 700) * (1 - span(m, out, 260))
        flames(back, box.x - 20, box.x + box.w + 20, box.y + box.h, 150 * up, Math.floor(m / 68), tones, K)
      },
      front(m) {
        const beat = Math.floor(m / 68)
        for (const p of lit) {
          const [x, y] = now(p),
            age = ease((m - 300) / 300)
          flames(
            c,
            x - p.w * 0.48,
            x + p.w * 0.48,
            y - p.h * 0.36,
            Math.min(58, 26 + p.h * 0.5) * age,
            beat + p.i,
            tones,
            K,
          )
        }
        marks.forEach((p, i) => {
          const when = 300 + i * gap,
            k = ease((m - when + 90) / 100) * (1 - span(m, when + 130, 150))
          if (k <= 0.02) return
          const [x, y] = now(p),
            dx = (x - hit[0]) * k,
            dy = (y - hit[1]) * k,
            l = Math.hypot(dx, dy) || 1,
            wave = 70 * (1 - span(m, when - 90, 150)) + 8
          const lash = Array.from({ length: 19 }, (_, j): XY => {
            const u = j / 18,
              off = Math.sin(u * 7 + m / 40 + i) * wave * Math.sin(Math.PI * u)
            return [hit[0] + dx * u - (dy / l) * off, hit[1] + dy * u + (dx / l) * off]
          })
          chain(c, lash, 10, '#c9ccd6', K)
          c.save()
          c.translate(hit[0] + dx, hit[1] + dy)
          ink(c, star(10, 34, 34, 0.55, seed + beat), s.secondary, K, 2.4)
          c.restore()
        })
        c.translate(hit[0], hit[1])
        blast(c, 600, 430, span(m, out - 10, 440), seed, s.primary, K, s.secondary, 20)
      },
    }
  },
}
function crescentAt(x: number, y: number, w: number) {
  const p = new Path2D()
  p.ellipse(x, y, w, 3.2, 0, 0, tau)
  return p
}
