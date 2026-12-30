import {
  blade,
  crescent,
  ease,
  glow,
  ink,
  lerp,
  noise,
  poly,
  puff,
  star,
  strike,
  tau,
  twinkle,
  type XY,
} from '../render/brush'
import { arrow, crow, crystal, flake, flower, leaf } from '../render/props'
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
  // The cold spreads. Everything stops, properly stops, and for a second it is beautiful.
  'absolute-zero': (a) => {
    const { front: c, box, hit, seed } = a,
      K = inkOf(a.s),
      reach = Math.hypot(box.w, box.h),
      crack = 2500
    const ice = byDistance(a.pieces).map((p) => ({ p, when: 160 + (p.d / reach) * 1300 }))
    a.cue('whoosh', 0.8, 0.5)
    for (const { p, when } of ice)
      a.at(when, () => {
        p.k = 900
        p.c = 60
        p.to.r = (noise(p.i, seed) - 0.5) * 3
        p.filter = 'saturate(.2) brightness(1.28)'
        a.cue('sparkle', 0.3, 0.8 + noise(p.i, seed) * 0.7)
      })
    for (const when of [crack - 420, crack - 160])
      a.at(when, () => {
        a.cue('snap', 0.8, 0.8)
        a.shake(4)
      })
    a.at(crack, () => {
      a.flash()
      a.stop(110)
      a.shake(20)
      a.cue('clang', 1, 1.6)
      a.cue('boom', 0.8, 1.3)
      for (const { p } of ice) {
        p.filter = ''
        p.k = 230
        p.c = 13
        p.to = rest()
        kick(p, 260, p.a, (noise(p.i, seed + 1) - 0.5) * 260)
      }
    })
    return {
      ms: crack + 900,
      say: 500,
      front(m) {
        const melt = span(m, crack, 900),
          cold = smooth(span(m, 0, 1300)) * (1 - span(m, crack, 300))
        // A thin film of frost on the glass.
        c.fillStyle = `rgba(196,238,255,${(0.16 * cold).toFixed(3)})`
        c.fillRect(box.x, box.y, box.w, box.h)
        const front = smooth(span(m, 60, 1350)) * reach
        if (m < 1410) {
          c.save()
          c.translate(hit[0], hit[1])
          ink(c, crescent(front, front, 0, tau * 0.999, 12, 0.1), '#e9fbff', '#5bb7ee', 1)
          c.restore()
        }
        const n = 40
        for (let i = 0; i < n; i++) {
          // Crystals grow in from the edges of the scene.
          const side = i % 4,
            u = noise(i, seed + 3),
            x = side === 0 ? box.x : side === 1 ? box.x + box.w : box.x + box.w * u,
            y = side === 2 ? box.y : side === 3 ? box.y + box.h : box.y + box.h * u
          const a0 = [0, Math.PI, Math.PI / 2, -Math.PI / 2][side] + (noise(i, seed + 4) - 0.5) * 1.1,
            k =
              ease(span(m, 300 + noise(i, seed + 5) * 900, 420)) *
              (1 - span(m, crack + noise(i, seed) * 160, 300))
          crystal(c, x, y, a0, (46 + noise(i, seed + 6) * 96) * k, (9 + noise(i, seed + 7) * 10) * k, K)
        }
        for (const { p, when } of ice) {
          const k = ease(span(m, when - 60, 220))
          if (k <= 0) continue
          const [x, y] = now(p),
            hw = p.w / 2 + 9,
            hh = p.h / 2 + 7
          if (m < crack) {
            c.save()
            c.translate(x, y)
            c.rotate((p.p.r * Math.PI) / 180)
            const block: XY[] = []
            const corner: XY[] = [
              [-hw, -hh],
              [hw, -hh],
              [hw, hh],
              [-hw, hh],
            ]
            corner.forEach(([ax, ay], i) => {
              const [bx, by] = corner[(i + 1) % 4]
              for (let j = 0; j < 5; j++) {
                const u = j / 5,
                  off = (noise(j + i * 7, p.i + seed) - 0.3) * 9
                block.push([
                  (lerp(ax, bx, u) + (i === 1 ? off : i === 3 ? -off : 0)) * (0.7 + 0.3 * k),
                  (lerp(ay, by, u) + (i === 2 ? off : i === 0 ? -off : 0)) * (0.7 + 0.3 * k),
                ])
              }
            })
            const slab = poly(block)
            c.globalAlpha = 0.52 * k
            c.fillStyle = '#a9e4ff'
            c.fill(slab)
            c.globalAlpha = k
            c.strokeStyle = '#f4fdff'
            c.lineWidth = 2.6
            c.stroke(slab)
            // Light runs across the block at an angle.
            c.clip(slab)
            c.globalAlpha = 0.5 * k
            c.fillStyle = '#fff'
            for (const [at, wide] of [
              [0.2, 20],
              [0.34, 7],
              [0.8, 12],
            ]) {
              const px = lerp(-hw, hw, at)
              c.fill(
                poly([
                  [px + hh, -hh - 9],
                  [px + hh + wide, -hh - 9],
                  [px - hh + wide, hh + 9],
                  [px - hh, hh + 9],
                ]),
              )
            }
            if (m > crack - 420) {
              c.globalAlpha = 1
              c.strokeStyle = '#1c6da8'
              c.lineWidth = 1.8
              const split = new Path2D()
              for (let i = 0; i < (m > crack - 160 ? 5 : 2); i++) {
                let px = (noise(i, p.i + seed) - 0.5) * hw,
                  py = (noise(i, p.i + 3) - 0.5) * hh
                split.moveTo(px, py)
                const e = noise(i, p.i + 5) * tau
                for (let j = 0; j < 5; j++) {
                  px += Math.cos(e + (noise(j, i + p.i) - 0.5) * 1.8) * hw * 0.2
                  py += Math.sin(e + (noise(j, i + p.i) - 0.5) * 1.8) * hh * 0.4
                  split.lineTo(px, py)
                }
              }
              c.stroke(split)
            }
            c.restore()
            const drips = Math.min(7, Math.max(2, Math.round(p.w / 60)))
            for (let i = 0; i < drips; i++)
              crystal(
                c,
                p.x + p.p.x + lerp(-hw, hw, (i + 0.5) / drips) * 0.9,
                p.y + p.p.y + hh - 2,
                Math.PI / 2,
                (9 + noise(i, p.i + seed) * 17) * k,
                3.4 * k,
                K,
              )
          } else {
            const chips = Math.min(11, 4 + Math.round(p.w / 70))
            for (let i = 0; i < chips; i++) {
              const e = noise(i, p.i + seed + 2) * tau,
                fast = 90 + noise(i, p.i + seed + 3) * 260,
                size = (9 + noise(i, p.i + seed + 4) * 17) * (1 - melt)
              crystal(
                c,
                p.x + lerp(-hw, hw, noise(i, p.i + seed)) + Math.cos(e) * fast * melt,
                p.y + Math.sin(e) * hh + Math.sin(e) * fast * melt * 0.6 + 620 * melt * melt,
                e + melt * 8,
                size * 1.7,
                size * 0.46,
                K,
              )
            }
          }
        }
        for (let i = 0; i < 26; i++)
          flake(
            c,
            box.x + noise(i, seed + 8) * box.w + Math.sin(m / 500 + i) * 22,
            box.y + ((noise(i, seed + 9) * box.h + m * (0.05 + noise(i, seed) * 0.07)) % box.h),
            (5 + noise(i, seed + 2) * 9) * cold,
            m / 900 + i,
            '#f2fcff',
          )
      },
    }
  },
  // It comes up from below and it takes its time, because it knows it has already won.
  'poison-garden': (a) => {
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
  },
  // Every element gets its own arrow. The last arrow blinks.
  'emerald-archer': (a) => {
    const { s, front: c, hit, seed } = a,
      K = inkOf(s),
      marks = byDistance(others(a)),
      gap = Math.min(110, 1200 / marks.length),
      last = 420 + marks.length * gap + 200,
      bang = last + 640
    const shots = marks.map((p, i) => ({
      p,
      when: 380 + i * gap,
      // From up in the dark on the left, with a little spread.
      aim: 0.5 + (noise(i, seed) - 0.5) * 0.3,
      ox: (noise(i, seed + 1) - 0.5) * p.w * 0.72,
      oy: -p.h * 0.28,
    }))
    a.cue('rise', 0.4, 0.7)
    for (const { p, when, aim, ox } of shots)
      a.at(when, () => {
        // It hangs from the arrow by one corner now.
        p.k = 120
        p.c = 5
        p.to.r = Math.max(-13, Math.min(13, (-ox / p.w) * 34))
        p.to.y = 7
        kick(p, 460, aim, ox > 0 ? -180 : 180)
        a.cue('thud', 0.7, 1.5 + noise(p.i, seed) * 0.5)
        a.shake(4)
      })
    a.at(last, () => {
      a.cue('thud', 1, 1.2)
      a.shake(9)
    })
    for (const wait of [120, 280, 400, 480, 540, 590]) a.at(last + wait, () => a.cue('pop', 0.6, 1.8))
    a.at(bang, () => {
      a.flash()
      a.stop(80)
      a.shake(26)
      a.cue('boom', 1.3)
      for (const p of a.pieces) {
        p.to = rest()
        p.k = 170
        p.c = 12
        kick(p, p === a.hero ? 300 : 1200, p.a, (noise(p.i, seed + 3) - 0.5) * 700)
      }
    })
    return {
      ms: bang + 480,
      say: bang,
      front(m) {
        const fly = (
          x: number,
          y: number,
          when: number,
          aim: number,
          turn: number,
          long: number,
          tone: string,
        ) => {
          const k = span(m, when - 130, 130)
          if (k <= 0 || m > bang) return
          const away = (1 - k) * 1100,
            since = Math.max(0, m - when),
            shiver = Math.sin(since / 9) * 0.13 * Math.exp(-since / 90)
          const ax = x - Math.cos(aim) * away,
            ay = y - Math.sin(aim) * away
          if (k < 1)
            ink(
              c,
              blade(
                [
                  [ax - Math.cos(aim) * 340, ay - Math.sin(aim) * 340],
                  [ax, ay],
                ],
                (u) => 13 * u,
              ),
              s.secondary,
              K,
              1.4,
            )
          arrow(c, ax, ay, aim + turn + shiver, long, tone, K, 1.15)
        }
        for (const { p, when, aim, ox, oy } of shots) {
          const [x, y] = now(p),
            r = (p.p.r * Math.PI) / 180
          fly(
            x + ox * Math.cos(r) - oy * Math.sin(r) + 7,
            y + ox * Math.sin(r) + oy * Math.cos(r) + 5,
            when,
            aim,
            r * 0.4,
            94,
            p.i % 3 ? s.primary : s.secondary,
          )
        }
        fly(hit[0], hit[1], last, 0.5, 0, 128, s.secondary)
        const since = m - last
        if (since > 0 && m < bang) {
          const on = [120, 280, 400, 480, 540, 590].some((at) => since > at && since < at + 60)
          c.save()
          c.translate(hit[0] - 40, hit[1] - 22)
          if (on) glow(c, 90, 90, '#ff3b2f', 0.9)
          c.fillStyle = on ? '#ff5b46' : '#5a1510'
          c.beginPath()
          c.arc(0, 0, 7, 0, tau)
          c.fill()
          c.restore()
        }
        const k = span(m, bang, 440)
        if (k <= 0 || k >= 1) return
        c.translate(hit[0], hit[1])
        glow(c, 520, 360, s.secondary, 1 - k)
        ink(c, star(20, 80 + 520 * ease(k), 60 + 380 * ease(k), 0.66, seed, ease(k) * 0.72), s.primary, K, 3)
        const ring = 90 + 620 * ease(k)
        ink(c, crescent(ring, ring * 0.66, 0, tau * 0.999, 30 * (1 - k), 0.1), s.secondary, K, 2)
      },
    }
  },
  // Nothing on the page has moved. It only looks that way to you.
  'fear-toxin': (a) => {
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
  },
}
