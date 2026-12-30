import {
  blade,
  crescent,
  ease,
  glow,
  ink,
  lerp,
  noise,
  poly,
  star,
  strike,
  tau,
  twinkle,
  type XY,
} from '../render/brush'
import { byDistance, inkOf, kick, now, others, rest, send, type Act, fit } from './stage'

const span = (m: number, from: number, long: number) => Math.min(1, Math.max(0, (m - from) / long))
const inside = (m: number, from: number, long: number) => m >= from && m < from + long
const smooth = (t: number) => t * t * (3 - 2 * t)

export const dc: Record<string, Act> = {
  // The lights go out. Only the searchlight under the cursor shows anything, and something is in there.
  'dark-vigilante': (a) => {
    const { s, front: c, pointer, seed } = a,
      light = { x: a.hit[0], y: a.hit[1] },
      dark = 4300
    a.cue('thud', 1.2, 0.6)
    a.shake(8)
    const hits = [1100, 1900, 2600, 3200, 3650]
    const marks = others(a).sort((p, q) => noise(p.i, seed) - noise(q.i, seed))
    hits.forEach((when, i) => {
      const p = marks[i % marks.length]
      if (!p) return
      a.at(when, () => {
        kick(p, 1300, noise(i, seed) * tau, 560)
        a.cue('whoosh', 0.7, 1.2)
        a.cue('thud', 0.8, 0.9)
        a.shake(6)
      })
    })
    a.at(dark, () => {
      a.cue('thud', 1, 0.9)
      a.shake(10)
      marks.forEach((p) => kick(p, 260))
    })
    return {
      ms: dark + 380,
      say: 1100,
      step(_, dt) {
        const k = 1 - Math.exp(-dt * 9)
        light.x += (pointer.x - light.x) * k
        light.y += (pointer.y - light.y) * k
      },
      front(m) {
        // Two dying flickers, then nothing.
        const off = m < 90 ? 0.8 : m < 170 ? 0.1 : m < 230 ? 0.9 : m < 290 ? 0.35 : 1,
          on = m > dark ? (m < dark + 90 ? 0.3 : m < dark + 170 ? 0.85 : 0) : off
        const r = 150 * ease(span(m, 320, 420)) * (1 - span(m, dark - 200, 200))
        // The whole screen goes dark, not only the scene.
        c.beginPath()
        c.rect(-40, -400, innerWidth + 80, innerHeight + 800)
        if (r > 1) c.ellipse(light.x, light.y, r * 1.16, r, 0, 0, tau, true)
        c.fillStyle = '#02030a'
        c.globalAlpha = on * 0.985
        c.fill('evenodd')
        c.globalAlpha = 1
        if (r > 1) {
          const base: XY = [innerWidth * 0.5, innerHeight + 30],
            e = Math.atan2(light.y - base[1], light.x - base[0]) + Math.PI / 2
          const beam = c.createLinearGradient(base[0], base[1], light.x, light.y)
          beam.addColorStop(0, s.secondary + '88')
          beam.addColorStop(1, s.secondary + '08')
          c.fillStyle = beam
          c.fill(
            poly([
              [base[0] - 7, base[1]],
              [base[0] + 7, base[1]],
              [light.x + Math.cos(e) * r * 1.1, light.y + Math.sin(e) * r],
              [light.x - Math.cos(e) * r * 1.1, light.y - Math.sin(e) * r],
            ]),
          )
          c.fillStyle = s.secondary + '26'
          c.beginPath()
          c.ellipse(light.x, light.y, r * 1.16, r, 0, 0, tau)
          c.fill()
          c.strokeStyle = s.secondary
          c.lineWidth = 3
          c.stroke()
        }
        hits.forEach((when, i) => {
          const p = marks[i % marks.length],
            k = span(m, when - 190, 260)
          if (!p || k <= 0 || k >= 1) return
          // A blade crosses the dark. It glints even outside the light.
          const e = noise(i, seed) * tau,
            x = p.x - Math.cos(e) * 520 * (0.73 - k),
            y = p.y - Math.sin(e) * 520 * (0.73 - k)
          c.save()
          c.translate(x, y)
          c.rotate(m * 0.03)
          ink(c, star(3, 24, 24, 0.24, 2), '#11152a', '#8f9cc9', 1.2)
          c.restore()
        })
      },
    }
  },
  // Something laps the page too fast to see and spins whatever it passes.
  'speed-force': (a) => {
    const { s, front: c, hit, seed } = a,
      marks = others(a).sort((p, q) => p.a - q.a),
      stops: XY[] = [hit, ...marks.map((p): XY => [p.x, p.y])],
      laps = 3,
      total = laps * stops.length,
      long = 1500
    const place = (u: number): XY => {
      const at = Math.max(0, u) * total,
        i = Math.floor(at),
        k = smooth(at - i),
        from = stops[i % stops.length],
        to = stops[(i + 1) % stops.length]
      return [lerp(from[0], to[0], k), lerp(from[1], to[1], k)]
    }
    const run = (m: number) => (m / long) ** 1.5
    marks.forEach((p, i) => {
      p.k = 130
      p.c = 9
      for (let lap = 0; lap < laps; lap++) {
        const when = ((lap * stops.length + i + 1) / total) ** (1 / 1.5) * long
        a.at(when, () => {
          p.v.r += (lap + 1) * 520 * (i % 2 ? 1 : -1)
          kick(p, 420 + lap * 280, noise(i + lap, seed) * tau)
          a.cue('whoosh', 0.35, 1.2 + lap * 0.4)
        })
      }
    })
    a.cue('zap', 1)
    a.at(long, () => {
      a.flash()
      a.shake(22)
      a.stop(60)
      a.cue('boom', 1.1, 1.1)
      a.pieces.forEach((p) => kick(p, 1200, p.a, 200))
    })
    return {
      ms: long + 260,
      front(m) {
        const beat = seed + Math.floor(m / 40),
          u = run(Math.min(m, long)),
          out = span(m, long, 260)
        const trail = Array.from({ length: 46 }, (_, i) => place(u - (i / 45) * 0.17))
        for (const [w, color, off] of [
          [30, '#8d0a06', 0],
          [20, s.primary, 4],
          [10, s.secondary, -3],
          [4, '#fff', 0],
        ] as const) {
          c.fillStyle = color
          c.fill(
            blade(
              trail.map(([x, y], i): XY => [x, y + off + (noise(i, beat) - 0.5) * 7]),
              (k) => w * (1 - k) * (1 - out),
            ),
          )
        }
        for (let i = 0; i < 5; i++) {
          const from = trail[i * 6]
          strike(
            c,
            from,
            [from[0] + (noise(i, beat) - 0.5) * 170, from[1] + (noise(i, beat + 1) - 0.5) * 140],
            9 * (1 - out),
            beat + i,
            ['#7a0503', s.secondary, '#fff'],
            5,
          )
        }
      },
    }
  },
  // Hard light builds a cage around every element, hoists it, then switches off.
  'emerald-constructs': (a) => {
    const { s, front: c, back, hit, seed, box } = a,
      marks = byDistance(a.pieces),
      gap = Math.min(70, 520 / marks.length),
      drop = 1750
    marks.forEach((p, i) =>
      a.at(200 + i * gap, () => {
        a.cue('clang', 0.32, 1.1 + i * 0.05)
        p.k = 90
        p.c = 11
        p.to.y = -34 - noise(i, seed) * 30
        p.to.sx = p.to.sy = 1.05
        p.to.r = (noise(i, seed) - 0.5) * 7
      }),
    )
    a.at(drop, () => {
      a.cue('thud', 1.2, 0.8)
      a.shake(18)
      marks.forEach((p) => {
        p.to = rest()
        p.k = 420
        p.c = 17
        p.v.y = 900
      })
    })
    return {
      ms: drop + 260,
      back(m) {
        const k = ease(span(m, 0, 400)) * (1 - span(m, drop, 200))
        back.strokeStyle = s.secondary
        back.globalAlpha = 0.34 * k
        back.lineWidth = 1
        back.beginPath()
        for (let x = box.x + ((hit[0] - box.x) % 34); x < box.x + box.w; x += 34) {
          back.moveTo(x, box.y + box.h * (1 - k))
          back.lineTo(x, box.y + box.h)
        }
        for (let y = box.y + ((hit[1] - box.y) % 34); y < box.y + box.h; y += 34) {
          back.moveTo(box.x, y)
          back.lineTo(box.x + box.w * k, y)
        }
        back.stroke()
      },
      front(m) {
        const out = span(m, drop, 240)
        marks.forEach((p, i) => {
          const k = ease(span(m, 60 + i * gap, 320))
          if (k <= 0 || out >= 1) return
          const [x, y] = now(p),
            w = p.w / 2 + 12,
            h = p.h / 2 + 12,
            deep = 11
          const near: XY[] = [
              [x - w, y - h],
              [x + w, y - h],
              [x + w, y + h],
              [x - w, y + h],
            ],
            far = near.map(([px, py]): XY => [px + deep, py - deep])
          c.globalAlpha = 1 - out
          // Hard light: two lit faces and a bright front edge.
          c.fillStyle = '#0b7a45'
          c.fill(poly([near[0], near[1], far[1], far[0]]))
          c.fillStyle = '#075a34'
          c.fill(poly([near[1], near[2], far[2], far[1]]))
          c.fillStyle = s.secondary + '2e'
          c.fill(poly(near))
          const long = 4 * (w + h)
          c.setLineDash([long * k, long])
          for (const [wide, color] of [
            [6, '#0b7a45'],
            [2.4, '#d5ffe9'],
          ] as const) {
            c.lineWidth = wide
            c.strokeStyle = color
            c.stroke(poly(near))
          }
          c.setLineDash([])
        })
      },
    }
  },
  // Heat vision drags a molten line across the page. What it touches jumps and glows.
  'solar-strength': (a) => {
    const { s, front: c, back, hit, box, seed } = a,
      long = 950,
      start = 220
    const from: XY = [box.x - 20, box.y + box.h * 0.72],
      to: XY = [box.x + box.w + 20, box.y + box.h * 0.3]
    const spot = (u: number): XY => [lerp(from[0], to[0], u), lerp(from[1], to[1], u) + Math.sin(u * 9) * 16]
    a.cue('rise', 0.5, 2)
    a.at(start, () => a.cue('beam', 1.4, 0.6))
    a.at(start + 420, () => a.cue('beam', 1.2, 0.7))
    for (const p of others(a)) {
      const u = span(p.x, from[0], to[0] - from[0]),
        [, y] = spot(u),
        near = Math.abs(y - p.y) < p.h / 2 + 26
      a.at(start + u * long, () => {
        if (near) {
          p.filter = 'sepia(1) saturate(7) hue-rotate(-32deg) brightness(1.15)'
          kick(p, 900, y > p.y ? -Math.PI / 2 : Math.PI / 2, (noise(p.i, seed) - 0.5) * 420)
          a.cue('thud', 0.6, 1.1)
          a.shake(9)
        } else kick(p, 260, y > p.y ? -Math.PI / 2 : Math.PI / 2)
      })
      a.at(start + u * long + 520, () => (p.filter = ''))
    }
    return {
      ms: start + long + 700,
      back(m) {
        const u = span(m, start, long),
          cool = span(m, start + long, 700)
        if (u <= 0) return
        const line = Array.from({ length: 34 }, (_, i) => spot((i / 33) * u))
        const w = (k: number) => 15 * (1 - cool) * Math.sin(Math.PI * Math.min(1, k * 0.96 + 0.04)) ** 0.2
        ink(back, blade(line, w), '#5c1200', '#1a0500', 3)
        back.fillStyle = cool > 0.5 ? '#b8330a' : '#ffb02e'
        back.fill(blade(line, (k) => w(k) * 0.55 * (0.4 + k * 0.6)))
      },
      front(m) {
        const u = span(m, start, long)
        if (m < start) {
          c.translate(hit[0], hit[1])
          glow(c, 60 * span(m, 0, start), 34, s.secondary, 0.9)
          return
        }
        if (u >= 1) return
        const [x, y] = spot(u),
          jig = Math.sin(m) * 2
        for (const d of [-13, 13]) {
          const eye: XY[] = [
            [hit[0] + d, hit[1] - 4],
            [x + d * 0.3 + jig, y],
          ]
          ink(
            c,
            blade(eye, () => 12),
            s.secondary,
            '#6b0a00',
            1.6,
          )
          c.fillStyle = '#fff3c4'
          c.fill(blade(eye, () => 5))
        }
        c.translate(x, y)
        const r = 34 + noise(Math.floor(m / 30), seed) * 18
        ink(c, star(11, r, r, 0.45, seed + Math.floor(m / 40)), '#fff3c4', s.secondary, 4)
        for (let i = 0; i < 9; i++) {
          const e = -Math.PI * noise(i, Math.floor(m / 50) + seed),
            d = 30 + 60 * noise(i, m)
          c.fillStyle = '#ffd24a'
          c.fill(
            blade(
              [
                [Math.cos(e) * d * 0.5, Math.sin(e) * d * 0.5],
                [Math.cos(e) * d, Math.sin(e) * d],
              ],
              (k) => 5 * (1 - k),
            ),
          )
        }
      },
    }
  },
  // The lasso goes round the lot, pulls tight, and nothing leaves until she says so.
  'amazon-warrior': (a) => {
    const { s, front: c, seed, hit } = a,
      marks = a.pieces
    const cx = marks.reduce((n, p) => n + p.x, 0) / marks.length,
      cy = marks.reduce((n, p) => n + p.y, 0) / marks.length
    const wide = Math.max(...marks.map((p) => Math.abs(p.x - cx) + p.w / 2)) + 30,
      tall = Math.max(...marks.map((p) => Math.abs(p.y - cy) + p.h / 2)) + 26
    const pull = 620,
      free = 1650
    a.cue('whoosh', 1, 0.8)
    a.at(pull, () => {
      a.cue('whoosh', 1.1, 1.3)
      a.cue('thud', 0.9)
      a.shake(12)
      marks.forEach((p) => {
        p.k = 210
        p.c = 15
        send(p, lerp(cx, p.x, 0.52), lerp(cy, p.y, 0.62))
        p.to.r = (noise(p.i, seed) - 0.5) * 30
        p.to.sx = p.to.sy = 0.86
      })
    })
    a.at(1100, () => {
      a.cue('sparkle', 1)
      marks.forEach((p) => (p.filter = 'sepia(.7) saturate(2.4) brightness(1.12)'))
    })
    a.at(free, () => {
      a.flash()
      a.cue('slash', 1)
      a.cue('clang', 0.8)
      a.shake(20)
      marks.forEach((p) => {
        p.to = rest()
        p.filter = ''
        p.c = 9
        kick(p, 1500, Math.atan2(p.y - cy, p.x - cx), 160)
      })
    })
    const rope = (rx: number, ry: number, from: number, to: number, w: number, m: number) => {
      const loop = crescent(rx, ry, from, to, w, 0.08)
      ink(c, loop, s.secondary, '#4b2a02', 2.4)
      c.save()
      c.clip(loop)
      c.strokeStyle = '#9a5b08'
      c.lineWidth = 2.6
      c.beginPath()
      for (let i = 0; i < 130; i++) {
        const e = (i / 130) * tau + m * 0.0009
        c.moveTo(Math.cos(e) * rx - 6, Math.sin(e) * ry - 6)
        c.lineTo(Math.cos(e) * rx + 6, Math.sin(e) * ry + 6)
      }
      c.stroke()
      c.restore()
    }
    return {
      ms: free + 420,
      say: pull,
      front(m) {
        const tight = smooth(span(m, pull, 240)),
          out = span(m, free, 400)
        c.save()
        c.translate(cx, cy)
        const throwIn = ease(span(m, 0, 420)),
          rx = lerp(wide, wide * 0.6, tight) * throwIn * (1 + out * 0.9),
          ry = lerp(tall, tall * 0.68, tight) * throwIn * (1 + out * 0.9)
        if (out < 1 && throwIn > 0.05) {
          const turn = m < pull ? m * 0.006 : pull * 0.006
          c.rotate(-0.06 + Math.sin(m / 130) * 0.03 * (1 - tight))
          rope(rx, ry, turn, turn + tau * 0.998, 11 * (1 - out), m)
          if (tight > 0.4) {
            rope(rx * 1.02, ry * 0.42, 0, Math.PI, 10 * (1 - out), m)
            rope(rx * 1.02, ry * 0.42, Math.PI, tau, 10 * (1 - out), m)
          }
        }
        c.restore()
        if (out <= 0) {
          const end: XY = [cx + rx * 0.7, cy + ry * 0.72]
          ink(
            c,
            blade([hit, [(hit[0] + end[0]) / 2, (hit[1] + end[1]) / 2 + 30 * (1 - tight)], end], () => 7),
            s.secondary,
            '#4b2a02',
            2,
          )
        }
        if (inside(m, 1100, 560))
          marks.forEach((p) => {
            const [x, y] = now(p),
              k = span(m, 1100 + noise(p.i, seed) * 240, 320)
            if (k > 0 && k < 1)
              ink(
                c,
                twinkle(x + p.w * 0.3, y - p.h * 0.3, 40 * Math.sin(k * Math.PI)),
                '#fff',
                s.primary,
                1.8,
              )
          })
      },
    }
  },
  // The page floods. Elements float, bob and drift until the water drains.
  'ocean-king': (a) => {
    const { s, front: c, back, box, seed, pointer } = a,
      full = 3300,
      over = 50
    let level = box.y + box.h + 30
    const surface = (x: number, m: number) =>
      level +
      Math.sin(x * 0.011 + m * 0.0042) * 11 +
      Math.sin(x * 0.027 - m * 0.0061 + seed) * 5 -
      26 * Math.exp(-(((x - pointer.x) / 70) ** 2)) * (Math.abs(pointer.y - level) < 130 ? 1 : 0)
    a.cue('splash', 1.4, 0.5)
    a.at(500, () => a.cue('splash', 0.9, 0.7))
    a.at(1600, () => a.cue('splash', 0.5, 0.9))
    a.at(full, () => {
      a.cue('splash', 1, 0.6)
      a.cue('whoosh', 0.7, 0.5)
    })
    const wet = new Set<number>()
    const body = (m: number, down: number) => {
      const top: XY[] = Array.from({ length: 50 }, (_, i) => {
        const x = box.x - over + (i / 49) * (box.w + over * 2)
        return [x, surface(x, m + down * 30) + down]
      })
      return poly([...top, [box.x + box.w + over, box.y + box.h + 30], [box.x - over, box.y + box.h + 30]])
    }
    return {
      ms: full + 850,
      say: 500,
      step(m) {
        const rise = smooth(span(m, 0, 1300)) * (1 - span(m, full, 800) ** 1.6)
        level = box.y + box.h + 34 - rise * (box.h * 0.74 + 34)
        for (const p of a.pieces) {
          const y = surface(p.x, m),
            deep = p.y + p.h * 0.2 - y
          if (deep <= 0) {
            p.to = rest()
            continue
          }
          if (!wet.has(p.i)) {
            wet.add(p.i)
            p.v.r = (noise(p.i, seed) - 0.5) * 260
            a.cue('pop', 0.4, 0.5 + noise(p.i, seed))
          }
          p.k = 26
          p.c = 4.4
          const slope = (surface(p.x + 26, m) - surface(p.x - 26, m)) / 52
          p.to.y = -Math.min(deep * 0.72, box.h * 0.5) + Math.sin(m / 330 + p.i * 1.7) * 9
          p.to.x = Math.sin(m / 720 + p.i * 2.3) * 26
          p.to.r = slope * 52 + Math.sin(m / 470 + p.i) * 7
        }
      },
      back(m) {
        back.globalAlpha = 0.9
        back.fillStyle = '#04506e'
        back.fill(body(m, -9))
      },
      front(m) {
        const wave = body(m, 0)
        c.globalAlpha = 0.5
        c.fillStyle = s.primary
        c.fill(wave)
        c.save()
        c.clip(wave)
        c.globalAlpha = 0.42
        c.strokeStyle = '#e8ffff'
        c.lineWidth = 3
        for (let i = 0; i < 16; i++) {
          const x = box.x + noise(i, seed) * box.w,
            y = box.y + box.h - (((m * (0.07 + noise(i, seed + 1) * 0.1) + i * 90) % (box.h + 60)) - 20)
          c.beginPath()
          c.arc(x + Math.sin(m / 210 + i) * 8, y, 3 + noise(i, seed + 2) * 8, 0, tau)
          c.stroke()
        }
        c.restore()
        c.globalAlpha = 1
        const crest = Array.from({ length: 60 }, (_, i): XY => {
          const x = box.x - over + (i / 59) * (box.w + over * 2)
          return [x, surface(x, m)]
        })
        ink(
          c,
          blade(crest, (u) => 8 + Math.sin(u * 40 + m * 0.01) * 3),
          '#f2ffff',
          inkOf(s),
          1.6,
        )
      },
    }
  },
  // Every element is a card. They flip, get shuffled, and are dealt back wrong.
  'chaos-carnival': (a) => {
    const { s, front: c, seed, box } = a,
      marks = a.pieces,
      turned = new Set<number>()
    const deal = marks.map((_, i) => i).sort(() => Math.random() - 0.5)
    const flip = (from: number, face: boolean) =>
      marks.forEach((p, i) => {
        const when = from + i * 26
        a.at(when, () => {
          p.k = 420
          p.c = 30
          p.to.sx = 0.02
          a.cue('pop', 0.35, 1 + noise(i, seed))
        })
        a.at(when + 150, () => {
          if (face) turned.delete(p.i)
          else turned.add(p.i)
          p.opacity = face ? 1 : 0
          p.to.sx = 1
        })
      })
    a.cue('boing', 1)
    flip(60, false)
    const shuffle = (when: number, by: number) =>
      a.at(when, () => {
        a.cue('whoosh', 0.8, 1 + by * 0.3)
        marks.forEach((p, i) => {
          const to = marks[deal[(deal.indexOf(i) + by) % deal.length]]
          p.k = 120
          p.c = 15
          send(p, fit(to.x, p, box), to.y)
          p.v.r = (noise(i, seed + by) - 0.5) * 900
        })
      })
    shuffle(760, 1)
    shuffle(1120, 2)
    shuffle(1480, 3)
    flip(1900, true)
    a.at(2450, () => {
      a.shake(10)
      a.cue('boing', 0.8, 0.7)
      a.cue('boing', 0.8, 1.1)
      marks.forEach((p) => {
        p.v.r = (noise(p.i, seed) - 0.5) * 700
      })
    })
    return {
      ms: 2900,
      say: 2450,
      front() {
        for (const p of marks) {
          if (!turned.has(p.i)) continue
          const [x, y] = now(p),
            w = p.w / 2,
            h = p.h / 2
          c.save()
          c.translate(x, y)
          c.rotate((p.p.r * Math.PI) / 180)
          c.scale(p.p.sx, p.p.sy)
          const plate = new Path2D()
          plate.roundRect(-w, -h, w * 2, h * 2, Math.min(9, h * 0.4))
          ink(c, plate, '#fdfbff', inkOf(s), 1.5)
          c.clip(plate)
          const inner = new Path2D()
          inner.roundRect(-w + 5, -h + 5, w * 2 - 10, h * 2 - 10, 4)
          c.fillStyle = s.primary
          c.fill(inner)
          c.clip(inner)
          c.fillStyle = s.secondary
          for (let row = 0, py = -h; py < h + 12; py += 12, row++)
            for (let px = -w + (row % 2) * 10; px < w + 12; px += 20)
              c.fill(
                poly([
                  [px, py - 7],
                  [px + 6, py],
                  [px, py + 7],
                  [px - 6, py],
                ]),
              )
          c.restore()
        }
      },
    }
  },
  // Gravity does the talking. Everything ends up on the floor.
  'cosmic-tyrant': (a) => {
    const { s, front: c, back, hit, box, seed } = a,
      K = inkOf(s),
      stand = 2300
    const marks = others(a).sort((p, q) => q.y - p.y)
    a.cue('rise', 0.7, 0.6)
    a.at(420, () => {
      a.flash()
      a.stop(130)
      a.shake(24)
      a.cue('boom', 1.5, 0.7)
    })
    const landed = new Set<number>()
    marks.forEach((p, i) =>
      a.at(430 + i * 28, () => {
        p.fall = { g: 5200, floor: box.y + box.h - p.h / 2 - 6 - Math.min(90, i * 7) }
        p.v.x = (noise(i, seed) - 0.5) * 340
        p.v.r = (noise(i, seed + 1) - 0.5) * 90
      }),
    )
    if (a.hero) {
      a.hero.to.sx = a.hero.to.sy = 1.18
      a.hero.to.y = -12
      a.hero.k = 90
    }
    a.at(stand, () => {
      a.cue('whoosh', 0.8, 0.6)
      marks.forEach((p) => {
        p.fall = undefined
        p.k = 90
        p.c = 12
        p.to = rest()
      })
    })
    return {
      ms: stand + 200,
      say: 420,
      step() {
        for (const p of marks) {
          if (!p.fall) continue
          if (p.y + p.p.y > p.fall.floor - 2 && !landed.has(p.i)) {
            landed.add(p.i)
            a.cue('thud', 0.7, 0.7 + noise(p.i, seed) * 0.5)
            a.shake(13)
            p.p.sy = 0.78
            p.p.sx = 1.07
          }
          if (landed.has(p.i)) p.p.sy += (0.94 - p.p.sy) * 0.08
        }
      },
      back(m) {
        const k = span(m, 420, 200) * (1 - span(m, stand, 200))
        back.globalAlpha = 0.5 * k
        for (let i = 0; i < 26; i++) {
          const x = box.x + noise(i, seed) * box.w,
            y = box.y + ((m * 1.6 + noise(i, seed + 1) * box.h * 2) % (box.h + 200)) - 100
          back.fillStyle = i % 3 ? s.primary : s.secondary
          back.fill(
            blade(
              [
                [x, y - 90],
                [x, y + 90],
              ],
              (u) => 6 * Math.sin(u * Math.PI),
            ),
          )
        }
      },
      front(m) {
        c.translate(hit[0], hit[1])
        const k = span(m, 0, 420)
        if (k < 1) {
          const r = 250 * (1 - k) + 30
          ink(c, crescent(r * 1.4, r, 0, tau * 0.999, 16 * k, 0.1), s.primary, K, 3)
        }
        const wave = span(m, 420, 360)
        if (wave > 0 && wave < 1) {
          const r = 60 + 640 * ease(wave)
          ink(c, crescent(r, r * 0.6, 0, tau * 0.999, 42 * (1 - wave), 0.1), s.secondary, '#2a0502', 4)
        }
        const e = (0.5 + Math.sin(m / 80) * 0.12) * (1 - span(m, stand, 200))
        glow(c, 190, 120, s.primary, e * 0.7)
      },
    }
  },
}
