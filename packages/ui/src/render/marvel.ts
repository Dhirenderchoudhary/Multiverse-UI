import {
  INK,
  PAPER,
  blade,
  chunk,
  crescent,
  ease,
  glow,
  halftone,
  ink,
  krackle,
  lerp,
  noise,
  poly,
  puff,
  sector,
  star,
  strike,
  tau,
  wedges,
  type Brush,
  type Paint,
  type XY,
} from './brush'
import { chain, flames, shield } from './props'
import type { PowerOf } from '../powers'
const K = INK.marvel
type Lightning = [string, string, string]
type C = CanvasRenderingContext2D

/** Held drawings stop at 88% of a burst, so everything has to be gone by then. */
const run = (t: number) => Math.min(1, t / 0.86)
const span = (u: number, from: number, to: number) => Math.min(1, Math.max(0, (u - from) / (to - from)))

/** A torn piece of a burst, turning as it flies. */
function scrap(c: C, x: number, y: number, long: number, wide: number, a: number, fill: string) {
  if (long < 3) return
  c.save()
  c.translate(x, y)
  c.rotate(a)
  ink(
    c,
    poly([
      [long, 0],
      [-long * 0.5, -wide],
      [-long * 0.28, wide * 0.7],
    ]),
    fill,
    K,
    2,
  )
  c.restore()
}
/**
 * Two printed plates out of register. The middle burns through at once, then the points break off
 * and tumble away.
 */
function burst({ c, t, r, w, h, seed }: Brush, outer: string, inner: string, dots: string, n = 13) {
  const u = run(t),
    x = (w + r * 0.8) * ease(u * 7) * (1 + u * 0.24),
    y = (h + r * 0.66) * ease(u * 7) * (1 + u * 0.24)
  if (u < 0.42) {
    // The outline is redrawn every few frames, as if each one had been inked by hand.
    const hand = seed + Math.floor(u * 11) * 0.013,
      hole = span(u, 0.12, 0.42) * 0.66
    const shape = star(n, x, y, 0.62, hand, hole)
    c.save()
    c.translate(5, 6)
    c.fillStyle = K
    c.fill(shape, 'evenodd')
    c.restore()
    ink(c, shape, outer, K, 2.6)
    halftone(c, shape, x, y, dots, 9)
    const heart = 0.72 * (1 - span(u, 0.16, 0.36))
    if (heart > 0.45) ink(c, star(n, x * heart, y * heart, 0.66, hand + 1, hole * 1.2), inner, K, 0)
    return
  }
  const fly = span(u, 0.42, 1)
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.2) / n) * tau + (noise(i, seed) - 0.5) * 0.3,
      d = 0.84 + ease(fly) * (0.24 + noise(i, seed + 1) * 0.34)
    const size = r * (0.24 + noise(i, seed + 2) * 0.14) * (1 - fly) ** 0.8
    scrap(
      c,
      Math.cos(a) * x * d,
      Math.sin(a) * y * d + 46 * fly * fly,
      size,
      size * 0.46,
      Math.atan2(Math.sin(a) * y, Math.cos(a) * x) + (noise(i, seed + 3) - 0.5) * 7 * fly,
      i % 3 ? outer : inner,
    )
  }
}
/** Lines thrown to the neighbouring controls. They leave from the rim, so the label stays clear. */
function tether({ c, g, t, w, h }: Brush, zap?: Lightning) {
  const u = run(t),
    beat = Math.floor(t * 14)
  for (const [i, [ax, ay]] of (g.anchors ?? []).entries()) {
    const dx = ax - g.x,
      dy = ay - g.y,
      rim = Math.min(w / (Math.abs(dx) || 1), h / (Math.abs(dy) || 1), 1),
      out = Math.max(rim, Math.min(1, u * 7)),
      // The near end lets go and the line whips over to the neighbour.
      loose = lerp(rim, 1, span(u, 0.5, 0.92) ** 1.5)
    if (loose >= out) continue
    const from: XY = [dx * loose, dy * loose],
      to: XY = [dx * out, dy * out]
    if (zap) {
      if (beat % 3 < 2) strike(c, from, to, 13 * (1 - u), i + beat, zap, 9)
    } else {
      const sag = Math.sin(u * 24) * 30 * (1 - u) + 60 * span(u, 0.5, 1)
      const line = Array.from({ length: 13 }, (_, j): XY => {
        const k = j / 12
        return [lerp(from[0], to[0], k), lerp(from[1], to[1], k) + Math.sin(Math.PI * k) * sag]
      })
      ink(
        c,
        blade(line, () => 3.4),
        PAPER,
        K,
        1.6,
      )
    }
  }
}

/** One ant, seen from above, walking to the right. */
function ant(c: C, q: number, step: number) {
  c.strokeStyle = c.fillStyle = K
  c.lineWidth = Math.max(1, q * 0.22)
  c.beginPath()
  for (let i = -1; i < 2; i++)
    for (const d of [-1, 1]) {
      c.moveTo(i * q * 0.4, 0)
      c.lineTo(i * q * 0.9 + Math.sin(step + i * 2 + d) * q * 0.3, d * q * 1.15)
    }
  c.stroke()
  for (const [x, k] of [
    [-1.15, 0.72],
    [0, 0.42],
    [0.95, 0.52],
  ]) {
    c.beginPath()
    c.ellipse(x * q, 0, q * k * 1.2, q * k, 0, 0, tau)
    c.fill()
  }
}

export const marvel: Record<PowerOf<'marvel'>, Paint> = {
  // One shot to the right. Everything else is what the shot throws off.
  'arc-reactor': (b) => {
    const { c, t, r, w, h, s, seed } = b
    const u = run(t),
      x = w + r * 0.62,
      go = ease(u * 1.5)
    if (b.back) {
      const near = 0.3 + go * 0.8
      c.fillStyle = K
      c.fill(
        wedges(
          22,
          [w + r * near, h + r * near],
          [w + r * (near + 0.62 * (1 - u) + 0.05), h + r * (near + 0.5 * (1 - u) + 0.05)],
          6 * (1 - u),
          seed,
        ),
      )
      c.save()
      c.scale(1, (h + r * 0.62) / x)
      glow(c, x * 1.2, x * 1.2, '#8ef6ff', (1 - u) ** 1.5 * s.glow)
      // The reactor disc burns out from the middle and leaves as a thin ring.
      const wide = x * (0.42 + 0.72 * go),
        gap = wide * Math.min(0.985, span(u, 0.06, 0.62) ** 0.6)
      if (u < 0.8) {
        const core = sector(gap, wide, 0, tau - 0.001)
        ink(c, core, u < 0.12 ? '#fff' : '#5eeaff', K, 2.2)
        halftone(c, core, wide, wide, '#0b8fd0', 8)
      }
      // Armour segments spin up, unlock and scatter.
      for (let i = 0; i < 10; i++) {
        const off = span(u, 0.22 + noise(i, seed) * 0.16, 1),
          a = (i / 10) * tau + ease(u * 1.2) * 2.6,
          len = 0.48 * (1 - off) ** 0.8,
          open = x * (0.62 + 0.24 * ease(u * 6) + ease(off) * 0.62)
        if (len < 0.05) continue
        c.save()
        c.rotate(a)
        c.translate(open, 0)
        c.rotate(off * (i % 2 ? 4 : -4))
        c.translate(-open, 0)
        ink(c, sector(open, open + 18, -len / 2, len / 2), i % 2 ? s.primary : s.secondary, K, 2)
        c.fillStyle = '#ffffff90'
        c.fill(sector(open + 11, open + 14, -len * 0.4, len * 0.2))
        c.restore()
      }
      c.restore()
    } else {
      // The head of the beam leaves first and the tail chases it.
      const head = w + 6 + r * 3.1 * ease(u * 3.4),
        tail = w + 6 + r * 3.1 * span(u, 0.2, 0.66) ** 1.4,
        thick = r * 0.42 * (1 - span(u, 0.12, 0.66)) + 3
      if (tail < head - 6 && u < 0.66) {
        const jag = Math.floor(t * 16)
        const beam = Array.from({ length: 9 }, (_, i): XY => [lerp(tail, head, i / 8), 0])
        const body = (k: number) =>
          blade(
            beam,
            (q) => thick * k * (0.7 + 0.3 * noise(Math.round(q * 8), seed + jag)) * (q > 0.95 ? 0.5 : 1),
          )
        ink(c, body(1), s.secondary, K, 2.6)
        c.fillStyle = '#7ff3ff'
        c.fill(body(0.7))
        c.fillStyle = '#fff'
        c.fill(body(0.36))
        c.save()
        c.translate(head, 0)
        ink(c, star(9, thick * 1.05, thick * 1.05, 0.5, seed + jag), '#fff', K, 2.2)
        c.restore()
      }
    }
  },
  // The web is shot, stretched, torn from the middle and falls away.
  'web-slinger': (b) => {
    const { c, r, t, w, h, s, seed } = b
    const u = run(t)
    if (b.back) {
      burst(b, s.primary, '#2b6fd6', '#8c0d1a', 11)
      // The line the control hangs from. It follows the swing in `moves`.
      const ms = t * s.duration * 1.3
      if (ms < 640) {
        const at = (from: number, to: number, a: number, z: number) => {
          const k = span(ms, from, to)
          return lerp(a, z, k * k * (3 - 2 * k))
        }
        const x = ms < 160 ? at(0, 160, 0, 50) : ms < 410 ? at(160, 410, 50, -44) : at(410, 640, -44, 26)
        const top: XY = [0, -h - r * 2]
        const line: XY[] = [top, [x * 0.45 + Math.sin(u * 30) * 5 * (1 - u), -h - r], [x, -42]]
        ink(
          c,
          blade(line, () => 4.4),
          PAPER,
          K,
          1.8,
        )
      }
      const open = ease(u * 6) * (1 + 0.16 * u),
        torn = span(u, 0.34, 0.95),
        fall = 90 * torn * torn,
        thin = 1 - torn * 0.6
      const spoke = (i: number, d: number): XY => {
        const j = i % 11,
          a = (j / 11) * tau + noise(j, seed) * 0.22 + torn * (noise(j, seed + 4) - 0.5) * 0.7
        return [
          Math.cos(a) * (w + r * 0.95) * d * open,
          Math.sin(a) * (h + r * 0.78) * d * open + fall * (0.6 + noise(j, seed + 5)),
        ]
      }
      c.lineCap = 'round'
      const web = new Path2D()
      for (let i = 0; i < 11; i++) {
        // Each thread goes at its own moment, from the inside out.
        const gap = Math.min(1, torn * (0.9 + noise(i, seed + 6) * 0.6))
        if (gap >= 0.98) continue
        web.moveTo(...spoke(i, gap))
        web.lineTo(...spoke(i, 1))
        for (const d of [0.34, 0.52, 0.7, 0.88]) {
          if (d < gap || span(u, 0, 0.16) < d * 0.8) continue
          const [x0, y0] = spoke(i, d),
            [x1, y1] = spoke(i + 1, d),
            pull = 0.83 + Math.sin(u * 34 + i) * 0.09 * (1 - u)
          web.moveTo(x0, y0)
          web.quadraticCurveTo(((x0 + x1) / 2) * pull, ((y0 + y1) / 2) * pull + torn * 14, x1, y1)
        }
      }
      c.strokeStyle = K
      c.lineWidth = 5.4 * thin
      c.stroke(web)
      c.strokeStyle = PAPER
      c.lineWidth = 2.5 * thin
      c.stroke(web)
    } else tether(b)
  },
  // A ring of sparks tears open, spins, and slams shut to a line.
  'mystic-portal': (b) => {
    const { c, r, t, s, w, h, seed } = b
    const u = run(t),
      shut = span(u, 0.56, 0.9),
      breathe = 1 + Math.sin(u * 17) * 0.05
    const x = (w + r * 0.62) * ease(u * 5) * breathe * (1 - shut ** 3),
      y = (h + r * 0.62) * ease(u * 4) * breathe * (1 - shut ** 0.6),
      turn = u * 9
    if (b.back) {
      glow(c, w + r, h + r, s.primary, 0.9 * s.glow * (1 - u))
      if (x > 6 && y > 1.5) {
        const disc = new Path2D()
        disc.ellipse(0, 0, x, y, 0, 0, tau)
        ink(c, disc, '#2b1a7a', K, 5)
        c.save()
        c.clip(disc)
        // The other side rushes past inside the ring.
        c.scale(1, y / x)
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * tau + noise(i, seed) + u * 2,
            d = (noise(i, seed + 1) + u * 2.4) % 1
          c.fillStyle = i % 3 ? '#b14bff' : '#ffcd47'
          c.fill(
            blade(
              [
                [Math.cos(a) * x * d * 0.6, Math.sin(a) * x * d * 0.6],
                [Math.cos(a) * x * (d + 0.12), Math.sin(a) * x * (d + 0.12)],
              ],
              (q) => 7 * d * q + 1,
            ),
          )
        }
        c.lineJoin = 'miter'
        for (const [n, spin, k] of [
          [4, turn * 0.6, 0.95],
          [4, turn * 0.6 + tau / 8, 0.95],
          [3, -turn, 0.62],
          [3, tau / 6 - turn, 0.62],
        ]) {
          const shape = poly(
            Array.from({ length: n }, (_, i): XY => {
              const a = spin + (i / n) * tau
              return [Math.cos(a) * x * k, Math.sin(a) * x * k]
            }),
          )
          c.strokeStyle = s.primary
          c.lineWidth = 3.4
          c.stroke(shape)
          c.strokeStyle = s.secondary
          c.lineWidth = 1.2
          c.stroke(shape)
        }
        c.restore()
        c.strokeStyle = s.primary
        c.lineWidth = 7
        c.stroke(disc)
        c.strokeStyle = '#fff6d0'
        c.lineWidth = 2
        c.stroke(disc)
      }
    }
    // Sparks thrown off along the tangent. When the ring shuts, the last of them fly free.
    const n = b.back ? 70 : 22
    for (let i = 0; i < n; i++) {
      const a = (i / n) * tau + turn + noise(i, seed) * 0.4,
        free = (noise(i, seed + 2) + u * 3) % 1,
        far = 1 + free * (0.35 + shut),
        len = (b.back ? 30 : 38) * (0.4 + noise(i, seed + Math.floor(t * 14))) * (1 - free) * (1 - shut * 0.5)
      const px = Math.cos(a) * Math.max(x, (w + r * 0.7) * shut) * far,
        py = Math.sin(a) * Math.max(y, 14) * far + free * 18
      if (len < 3 || (!b.back && Math.abs(py) < h)) continue
      const spark: XY[] = [
        [px, py],
        [px + Math.sin(a) * len - Math.cos(a) * len * 0.4, py - Math.cos(a) * len * 0.8],
      ]
      c.fillStyle = [s.primary, '#ff9d1a', '#fff6d0'][i % 3]
      c.fill(blade(spark, (q) => 5.6 * (1 - q)))
    }
  },
  // Every beat strikes somewhere new, and the sky answers twice.
  'thunder-god': (b) => {
    const { c, t, r, w, h, s, seed } = b
    const u = run(t),
      zap: Lightning = [K, s.secondary, '#fff'],
      beat = Math.floor(t * 14)
    if (b.back) {
      burst(b, s.primary, '#ffe14a', '#04307e', 15)
      const out = 0.55 + ease(u * 1.4) * 0.75
      krackle(c, w + r * out, h + r * out * 0.86, 13, seed, K, (1 - u) ** 0.8)
      for (let i = 0; i < 9; i++) {
        const life = (u * 3.1 + noise(i, seed) * 1.4) % 1.4
        if (life > 0.75 || u > 0.92) continue
        const round = Math.floor((u * 3.1 + noise(i, seed) * 1.4) / 1.4),
          a = (i / 9) * tau + round * 1.9 + noise(i, seed + round) * 0.5,
          from = 0.8 + life * 0.9
        strike(
          c,
          [Math.cos(a) * w * from, Math.sin(a) * h * from],
          [Math.cos(a) * (w + r * 1.35), Math.sin(a) * (h + r * 1.1)],
          24 * (1 - life / 0.75) * (1 - u * 0.4),
          beat + i,
          zap,
        )
      }
    } else {
      for (const [from, side, big] of [
        [0, 0.3, 34],
        [0.38, -0.7, 24],
      ]) {
        const k = span(u, from, from + 0.24)
        if (u >= from && k < 1)
          strike(
            c,
            [r * side * 1.4, -h - r * 1.7],
            [w * side, -h],
            big * (1 - k),
            seed + beat + from,
            [K, '#ffe14a', '#fff'],
            6,
          )
      }
      tether(b, zap)
    }
  },
  // The floor gives. Slabs jump, topple outward and sink while dust rolls away.
  'gamma-rage': (b) => {
    const { c, r, seed, t, w, h, s } = b
    const u = run(t)
    if (b.back) {
      burst(b, s.secondary, s.primary, '#2b7a0a', 12)
      const k = ease(u * 4),
        close = 1 - span(u, 0.5, 1)
      c.fillStyle = K
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * tau + 0.2
        const crack = Array.from({ length: 6 }, (_, j): XY => {
          const d = 0.4 + (j / 5) * 1.05 * k,
            e = a + (noise(i * 5 + j, seed) - 0.5) * 0.34
          return [Math.cos(e) * (w + r * 0.6) * d, Math.sin(e) * (h + r * 0.5) * d]
        })
        c.fill(blade(crack, (q) => 13 * (1 - q) * close))
      }
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.02 + (i / 8) * 0.96),
          late = Math.abs(i - 4) * 0.025,
          up = ease(span(u, late, late + 0.2)),
          down = span(u, 0.42 + late, 0.92),
          side = Math.cos(a)
        const tall = r * (0.42 + noise(i, seed) * 0.55) * up * (1 - down * 0.7),
          half = (11 + noise(i, seed + 1) * 9) * (1 - down * 0.6)
        if (tall < 4 || half < 5) continue
        c.save()
        c.translate(side * (w + r * (0.42 + 0.5 * ease(u))), h + 12 + Math.sin(a) * r * 0.2 + down * 26)
        c.rotate(side * (0.3 + down * 1.5) + (noise(i, seed + 2) - 0.5) * 0.3)
        ink(
          c,
          poly([
            [-half, 0],
            [-half * 0.6, -tall],
            [half * 0.5, -tall * 0.8],
            [half, 6],
          ]),
          '#6d6458',
          K,
          2.2,
        )
        c.fillStyle = '#a89b88'
        c.fill(
          poly([
            [-half, 0],
            [-half * 0.6, -tall],
            [0, -tall * 0.9],
            [-half * 0.2, 2],
          ]),
        )
        c.restore()
      }
      for (let i = 0; i < 8; i++) {
        const way = i % 2 ? 1 : -1,
          q = r * (0.1 + noise(i, seed + 7) * 0.12) * Math.sin(Math.PI * span(u, 0.02, 0.9)) ** 0.7
        puff(
          c,
          way * (w * 0.6 + r * (0.3 + noise(i, seed + 8) * 0.4 + ease(u * 1.3) * 0.9)),
          h + 14 - noise(i, seed + 9) * 16 - u * 14,
          q,
          '#fffdf4',
          '#c9d8a4',
          K,
          seed + i + u * 2,
        )
      }
    } else
      for (let i = 0; i < 11; i++) {
        const dir = (noise(i, seed + 4) - 0.5) * 2,
          fly = ease(u * 1.7)
        chunk(
          c,
          dir * (w + r * 1.3 * fly),
          h * 0.6 - r * (1.2 + noise(i, seed) * 1.1) * fly + 360 * u * u,
          (5 + noise(i, seed + 2) * 9) * (1 - u) ** 0.6,
          t * 12 + i,
          ['#cabda8', '#857a6b', '#4a4238'],
          K,
        )
      }
  },
  // Stored force comes back out in three waves of plates, after three claws go through.
  vibranium: (b) => {
    const { c, r, s, t, w, h } = b
    const u = run(t)
    if (b.back) {
      const x = w + r * 1.15,
        y = h + r * 0.95,
        q = 15
      glow(c, x, y, s.primary, 0.8 * s.glow * (1 - u) ** 1.4)
      for (let j = -9; j <= 9; j++)
        for (let i = -11; i <= 11; i++) {
          const px = (i + (j % 2 ? 0.5 : 0)) * q * 1.74,
            py = j * q * 1.5,
            d = Math.hypot(px / x, py / y)
          if (d > 1.06) continue
          let lit = 0
          for (const [wave, power] of [
            [0, 1],
            [0.2, 0.85],
            [0.4, 0.62],
          ]) {
            if (u < wave) continue
            const front = (u - wave) * 2.1 + 0.16
            lit = Math.max(
              lit,
              (1 - Math.abs(front - d) * 5.4) * power * Math.max(0, 1 - Math.max(0, front - 0.8) * 2.4),
            )
          }
          const size = q * 0.96 * Math.min(1, Math.max(0, lit * 1.7))
          if (size < 1.8) continue
          const twist = tau / 12 + (1 - lit) * 0.7
          const hex = poly(
            Array.from({ length: 6 }, (_, k): XY => {
              const a = (k / 6) * tau + twist
              return [px + Math.cos(a) * size, py + Math.sin(a) * size]
            }),
          )
          ink(c, hex, lit > 0.72 ? '#f2e2ff' : lit > 0.4 ? s.secondary : s.primary, K, 1.6)
        }
    } else
      for (const i of [0, 1, 2]) {
        // Each claw is a cut that travels: the front runs down and the back closes behind it.
        const cut = ease(span(u, i * 0.05, i * 0.05 + 0.2)),
          out = span(u, 0.1 + i * 0.05, 0.46 + i * 0.05) ** 1.3
        if (cut <= out || out >= 1) continue
        const x = w * 0.62 + (i - 1) * 24,
          y = h + r * 0.5
        const claw = Array.from({ length: 11 }, (_, j): XY => {
          const k = lerp(out, cut, j / 10)
          return [x + r * 0.5 - k * r + Math.sin(k * 3) * 8, -y + k * y * 2]
        })
        ink(
          c,
          blade(claw, (k) => 15 * Math.sin(Math.PI * k) * (1 - out * 0.5)),
          '#fff',
          K,
          2.2,
        )
        c.fillStyle = s.secondary
        c.fill(blade(claw, (k) => 5 * Math.sin(Math.PI * k)))
      }
  },
  // A hex circle opens, then loose red ribbons whip around it and peel off upward.
  'chaos-magic': (b) => {
    const { c, r, t, w, h, s, seed } = b
    const u = run(t)
    if (b.back) {
      glow(c, w + r, h + r * 0.8, s.primary, 0.85 * s.glow * (1 - u) ** 1.3)
      const open = ease(u * 5) * (1 + u * 0.3),
        leave = span(u, 0.42, 0.78)
      if (leave < 1) {
        c.save()
        c.scale(open, (open * (h + r * 0.7)) / (w + r * 0.7))
        c.rotate(-u * 5)
        const x = w + r * 0.62
        const mark = new Path2D()
        // The circle is wiped away along its own line.
        mark.arc(0, 0, x, leave * tau, tau)
        for (let i = 0; i < 7; i++) {
          if (i / 7 < leave) continue
          const a = ((i * 3) / 7) * tau,
            z = (((i + 1) * 3) / 7) * tau
          mark.moveTo(Math.cos(a) * x, Math.sin(a) * x)
          mark.lineTo(Math.cos(z) * x, Math.sin(z) * x)
        }
        c.strokeStyle = K
        c.lineWidth = 8
        c.stroke(mark)
        c.strokeStyle = s.primary
        c.lineWidth = 4.4
        c.stroke(mark)
        c.restore()
      }
      krackle(
        c,
        w + r * (0.3 + ease(u) * 0.8),
        h + r * (0.26 + ease(u) * 0.7),
        11,
        seed + u * 0.02,
        '#4a0418',
        (1 - u) ** 0.8,
      )
    }
    const n = b.back ? 6 : 2
    for (let i = 0; i < n; i++) {
      const late = noise(i, seed + (b.back ? 1 : 9)) * 0.3,
        // Ribbons in front start at the rim, so the label stays clear.
        near = b.back ? [w * 0.7, h * 0.8] : [w * 1.08, h * 1.7],
        head = ease(span(u, late, late + 0.5)),
        tail = span(u, late + 0.2, late + 0.68) ** 1.2
      if (head <= tail + 0.01) continue
      const way = i % 3 ? 1 : -1,
        start = (i / n) * tau + seed + u * 3 * way,
        turns = 2.6 + noise(i, seed + 3) * 1.8
      const wisp = Array.from({ length: 20 }, (_, j): XY => {
        const k = lerp(tail, head, j / 19),
          a = start + k * turns * way,
          sway = Math.sin(k * 8 + u * 20 + i) * 12 * k
        return [
          Math.cos(a) * (near[0] + k * r * 1.15 + sway),
          Math.sin(a) * (near[1] + k * r * 0.9 + sway) - k * k * r * 0.5 * u,
        ]
      })
      const fat = (b.back ? 34 : 15) * (1 - tail * 0.5)
      ink(
        c,
        blade(wisp, (k) => fat * Math.sin(Math.PI * k ** 0.7)),
        i % 2 ? s.secondary : s.primary,
        K,
        2.1,
      )
      c.fillStyle = '#ffd7e2'
      c.fill(blade(wisp, (k) => fat * 0.24 * Math.sin(Math.PI * k ** 0.7)))
    }
  },
  // Six stones close in. At the snap the sky they hold turns to dust and blows away.
  'cosmic-infinity': (b) => {
    const { c, r, t, w, h, s, seed } = b
    const u = run(t),
      snap = 0.4,
      x = w + r * 0.8,
      y = h + r * 0.62,
      gone = span(u, snap, 0.95)
    if (b.back) {
      if (u < snap) {
        const k = ease(u * 8) * (1 - 0.2 * span(u, 0.1, snap))
        const cloud = star(9, x * 1.15 * k, y * 1.15 * k, 0.8, seed + Math.floor(u * 14) * 0.02)
        ink(c, cloud, '#2a0d6e', K, 2.4)
        halftone(c, cloud, x * 1.15, y * 1.15, s.primary, 10)
        c.save()
        c.clip(cloud)
        c.fillStyle = '#fff'
        for (let i = 0; i < 34; i++) {
          // The stars fall toward the middle.
          const d = 1 - ((noise(i, seed + 2) + u * 1.8) % 1),
            a = noise(i, seed) * tau + u * 3
          c.fillRect(Math.cos(a) * x * d * 1.2, Math.sin(a) * y * d * 1.2, 1.4 + d * 2.4, 1.4 + d * 2.4)
        }
        c.restore()
        krackle(c, x * k * 1.05, y * k * 1.05, 16, seed + u * 0.05, s.secondary, 0.8)
      } else
        for (let i = 0; i < 90; i++) {
          // Left goes first, the way it does in the big version.
          const px = (noise(i, seed) - 0.5) * 2,
            py = (noise(i, seed + 1) - 0.5) * 2
          if (px * px + py * py > 1.05) continue
          const k = span(gone, (px + 1) * 0.2, (px + 1) * 0.2 + 0.6),
            q = (5 + noise(i, seed + 2) * 13) * (1 - k) ** 0.9
          if (q < 1) continue
          c.save()
          c.translate(
            px * x + k * r * (0.9 + noise(i, seed + 3)),
            py * y - k * r * (0.2 + noise(i, seed + 4) * 0.7),
          )
          c.rotate(k * 5 + i)
          ink(
            c,
            poly([
              [-q, -q * 0.6],
              [q * 0.7, -q],
              [q, q * 0.5],
              [-q * 0.4, q],
            ]),
            i % 4 ? (i % 2 ? '#2a0d6e' : s.primary) : s.secondary,
            K,
            1.5,
          )
          c.restore()
        }
    }
    ;['#8b3dff', '#2c7dff', '#ff2d3f', '#ff9417', '#2fd35c', '#ffd21f'].forEach((color, i) => {
      const a = (i / 6) * tau + ease(u * 1.1) * 8,
        front = Math.sin(a) > 0
      if (front === b.back) return
      // Tight around the control at the snap, then thrown clear.
      const d = u < snap ? 1.2 - 0.36 * ease(u / snap) : 0.84 + ease(gone) * 0.9,
        q = (15 + Math.sin(a) * 3) * ease(u * 8) * (1 - gone) ** 0.7
      if (q < 2) return
      c.save()
      c.translate(Math.cos(a) * x * d, Math.sin(a) * y * d)
      c.rotate(gone * (i % 2 ? 7 : -7))
      const gem = poly([
        [-q, -q * 0.3],
        [-q * 0.45, -q],
        [q * 0.45, -q],
        [q, -q * 0.3],
        [0, q * 1.1],
      ])
      ink(c, gem, color, K, 2.1)
      c.fillStyle = '#ffffffb0'
      c.fill(
        poly([
          [-q * 0.6, -q * 0.35],
          [-q * 0.3, -q * 0.8],
          [q * 0.25, -q * 0.8],
          [-q * 0.05, -q * 0.3],
        ]),
      )
      c.restore()
    })
  },
  // Each arm lashes out in its own time, feels around, and is sucked back in.
  symbiote: (b) => {
    const { c, r, t, s, w, h, seed } = b
    const u = run(t),
      tar = '#0d0b14',
      n = b.back ? 14 : 5
    if (b.back) {
      const swell = Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.5
      const body = poly(
        Array.from({ length: 44 }, (_, i): XY => {
          const a = (i / 44) * tau,
            wob = 1 + Math.sin(a * 5 + u * 22 + seed) * 0.08 + Math.sin(a * 3 - u * 15) * 0.09
          return [Math.cos(a) * (w + 24) * wob * swell, Math.sin(a) * (h + 24) * wob * swell]
        }),
      )
      if (swell > 0.2) ink(c, body, tar, s.secondary, 1.4)
    }
    for (let i = 0; i < n; i++) {
      const late = noise(i, seed + 6) * 0.34,
        out = ease(span(u, late, late + 0.16)),
        back = span(u, late + 0.3, late + 0.62) ** 1.6,
        reach = out * (1 - back)
      const a =
          (b.back ? (i / n) * tau + noise(i, seed) * 0.4 : -2.7 + i * 0.55 + noise(i, seed) * 0.3) +
          Math.sin(u * 9 + i) * 0.16,
        far = r * (b.back ? 1.35 : 0.42) * (0.6 + noise(i, seed + 1) * 0.55)
      const root: XY = [Math.cos(a) * w * (b.back ? 0.8 : 1.02), Math.sin(a) * h * (b.back ? 0.8 : 1.2)]
      if (reach > 0.05) {
        const arm = Array.from({ length: 14 }, (_, j): XY => {
          const k = j / 13,
            curl = Math.sin(k * 4.4 + u * 24 + i * 2) * 24 * k * (0.4 + back * 0.8)
          return [
            root[0] + Math.cos(a) * far * reach * k - Math.sin(a) * curl,
            root[1] + Math.sin(a) * far * reach * k + Math.cos(a) * curl + k * k * 14,
          ]
        })
        const fat = (b.back ? 30 : 13) * (0.45 + 0.55 * reach)
        ink(
          c,
          blade(arm, (k) => fat * (1 - k) ** 0.65 + (k > 0.85 ? 3 : 0)),
          tar,
          s.secondary,
          1.4,
        )
        const [ex, ey] = arm[13]
        c.fillStyle = tar
        c.beginPath()
        c.arc(ex, ey, (b.back ? 7 : 3.4) * reach, 0, tau)
        c.fill()
        c.fillStyle = '#ffffffc0'
        c.fill(
          blade(
            arm.slice(1, 8).map(([x, y]): XY => [x - fat * 0.14, y - fat * 0.18]),
            (k) => fat * 0.13 * Math.sin(Math.PI * k),
          ),
        )
      }
      // A drop comes off the tip as the arm turns back.
      const fly = span(u, late + 0.22, late + 0.72)
      if (b.back && fly > 0 && fly < 1) {
        const q = (4 + noise(i, seed + 3) * 7) * (1 - fly) ** 0.5,
          d = far * (1 + ease(fly) * 0.45)
        const drop = new Path2D()
        drop.ellipse(
          root[0] + Math.cos(a) * d,
          root[1] + Math.sin(a) * d + 90 * fly * fly,
          q * 0.75,
          q * 1.2,
          0,
          0,
          tau,
        )
        ink(c, drop, tar, s.secondary, 1.2)
      }
    }
  },
  // Thrown once. It comes off four walls and is back in hand before the last star fades.
  'star-shield': (b) => {
    if (!b.back) return
    const { c, t, r, w, h, s, seed } = b
    const u = run(t)
    burst(b, s.primary, '#fff', '#0b2466', 12)
    ;[s.secondary, '#fff', s.primary].forEach((tone, i) => {
      const k = span(u, 0.04 + i * 0.09, 0.6 + i * 0.13)
      if (k > 0 && k < 1)
        ink(
          c,
          crescent(w + r * (0.2 + ease(k)), h + r * (0.2 + ease(k) * 0.8), 0, tau * 0.999, 20 * (1 - k), 0.1),
          tone,
          K,
          2,
        )
    })
    const stops: XY[] = [
      [0, 0],
      [w + r * 0.85, -h - r * 0.36],
      [-w - r * 0.7, -h - r * 0.12],
      [w + r * 0.45, h + r * 0.55],
      [-w * 0.8 - r * 0.5, h + r * 0.45],
      [0, 0],
    ]
    const leg = span(u, 0.05, 0.84) * 5,
      i = Math.min(4, Math.floor(leg)),
      k = leg - i,
      from = stops[i],
      pos: XY = [lerp(from[0], stops[i + 1][0], k), lerp(from[1], stops[i + 1][1], k)],
      q = r * 0.27
    if (leg < 5) {
      ink(
        c,
        blade([from, [lerp(from[0], pos[0], 0.6), lerp(from[1], pos[1], 0.6)], pos], (e) => q * 1.5 * e),
        i % 2 ? '#fff' : s.secondary,
        K,
        2,
      )
      shield(c, pos[0], pos[1], q, u * 60, [s.secondary, s.primary], K)
    }
    for (let j = 1; j < 5; j++) {
      const age = leg - j
      if (age <= 0 || age >= 1.2) continue
      const size = r * 0.4 * (1 - age / 1.2) ** 0.7
      c.save()
      c.translate(stops[j][0], stops[j][1])
      ink(c, star(9, size, size, 0.42, seed + j), '#ffe14a', K, 2)
      c.restore()
    }
  },
  // Three cuts one way, three cuts back.
  'adamantium-claws': (b) => {
    const { c, t, r, w, h, s, seed } = b
    const u = run(t),
      x = w + r * 0.72,
      y = h + r * 0.68
    if (b.back) {
      burst(b, s.primary, s.secondary, '#a86400', 10)
      return
    }
    for (const [swipe, way] of [
      [0, 1],
      [1, -1],
    ]) {
      const from = 0.02 + swipe * 0.27,
        head = ease(span(u, from, from + 0.16)),
        tail = span(u, from + 0.2, from + 0.56) ** 1.5
      if (head <= tail + 0.01) continue
      for (let j = -1; j < 2; j++) {
        const off = j * (17 + h * 0.3),
          size = 1 - Math.abs(j) * 0.14
        const cut = Array.from({ length: 13 }, (_, i): XY => {
          const k = lerp(tail, head, i / 12) * 2 - 1
          return [way * k * x * size + off * 1.35, -k * y * size + off * 0.7 * way - (1 - k * k) * 15 * way]
        })
        ink(
          c,
          blade(cut, (k) => 17 * Math.sin(Math.PI * k) ** 0.8 * (1 - tail * 0.6)),
          '#e9f1fb',
          K,
          2.6,
        )
        c.fillStyle = s.secondary
        c.fill(blade(cut, (k) => 4.6 * Math.sin(Math.PI * k) * (1 - tail)))
        if (head < 1 || tail > 0.5) continue
        const [ex, ey] = cut[12],
          size2 = 17 * (1 - tail * 2)
        c.save()
        c.translate(ex, ey)
        ink(c, star(7, size2, size2, 0.36, seed + j + swipe), '#fff', K, 1.8)
        c.restore()
      }
    }
  },
  // Its outline rushes past in every size it could have been. Ants take the long way round.
  'quantum-shrink': (b) => {
    const { c, t, r, w, h, s, seed } = b
    const u = run(t),
      all = ease(u * 7) * (1 - span(u, 0.72, 1))
    const x = w + r * 0.55,
      y = h + r * 0.5
    if (b.back) {
      glow(c, w + r, h + r, s.secondary, 0.7 * s.glow * all)
      const rings = Array.from({ length: 8 }, (_, i) => ({ i, d: (i / 8 + u * 1.7) % 1 }))
      for (const { i, d } of rings.sort((p, q) => q.d - p.d)) {
        const far = d ** 1.4 * r * 1.05 * all,
          band = 13 * (1 - d) * all
        if (band < 1.2) continue
        const frame = new Path2D()
        const rect = (grow: number) => {
          const gw = Math.max(1, w + grow),
            gh = Math.max(1, h + grow * 0.86)
          frame.roundRect(-gw, -gh, gw * 2, gh * 2, Math.min(gw, gh, 10 + grow * 0.3))
        }
        rect(far)
        rect(far - band)
        ink(c, frame, [s.primary, '#fff', s.secondary][i % 3], K, 2)
      }
    }
    // Three electrons, in front of the control for half of each turn.
    for (let i = 0; i < 3; i++) {
      const tilt = (i / 3) * Math.PI + 0.3,
        a = u * 17 + i * 2.1
      for (let j = 7; j >= 0; j--) {
        const e = a - j * 0.13,
          px = Math.cos(e) * x * 1.15,
          py = Math.sin(e) * y * 0.42,
          size = (j ? 7 - j * 0.8 : 10) * all
        if (Math.sin(e) > 0 === b.back || size < 1.5) continue
        const dot = new Path2D(),
          lean = Math.sin(tilt) * 0.55
        dot.arc(px, py + px * lean * (y / x), size, 0, tau)
        ink(c, dot, j ? s.secondary : s.primary, K, j ? 0 : 2)
      }
    }
    if (b.back) return
    for (let i = 0; i < 7; i++) {
      // Along the top edge, down the side, and back along the bottom.
      const k = (i / 7 + u * 0.75 + noise(i, seed) * 0.05) % 1,
        long = 4 * (w + h),
        d = k * long,
        q = 5 * all
      if (q < 1.4) continue
      const [ax, ay, turn] =
        d < 2 * w
          ? [d - w, -h - 4, 0]
          : d < 2 * w + 2 * h
            ? [w + 4, d - 2 * w - h, Math.PI / 2]
            : d < 4 * w + 2 * h
              ? [w - (d - 2 * w - 2 * h), h + 4, Math.PI]
              : [-w - 4, h - (d - 4 * w - 2 * h), -Math.PI / 2]
      c.save()
      c.translate(ax, ay)
      c.rotate(turn)
      ant(c, q, u * 90 + i)
      c.restore()
    }
  },
  // A burning chain swings round it three times, then it lets go.
  'hellfire-rider': (b) => {
    const { c, t, r, w, h, s, seed } = b
    const u = run(t),
      beat = Math.floor(t * 17),
      fire = ease(u * 6) * (1 - span(u, 0.52, 0.94) ** 1.3)
    if (b.back) {
      glow(c, w + r, h + r, s.primary, 0.8 * s.glow * fire)
      const x = (w + r * 0.62) * (0.6 + 0.4 * fire)
      flames(c, -x, x, h + 14, (h * 2 + r * 1.35) * fire, beat, ['#c01804', s.primary, s.secondary], K)
      flames(c, -x * 0.62, x * 0.62, h + 10, (h * 2 + r * 0.72) * fire, beat + 3, ['#fff3c0'], K)
      for (let i = 0; i < 16; i++) {
        const k = (noise(i, seed) + u * 1.5) % 1,
          px = (noise(i, seed + 1) - 0.5) * 2.2 * x + Math.sin(k * 9 + i) * 9,
          q = (4 + noise(i, seed + 2) * 6) * (1 - k) * (1 - span(u, 0.8, 1))
        if (q < 1.3) continue
        const ember = new Path2D()
        ember.rect(px - q / 2, h - k * (h * 2 + r * 2), q, q)
        ink(c, ember, i % 2 ? s.secondary : '#fff3c0', K, 1.2)
      }
    }
    const loose = span(u, 0.6, 1),
      q = 9 * Math.min(1, u * 8) * (1 - loose) ** 0.6,
      turn = seed + ease(u * 0.9) * 15
    const loop = Array.from({ length: 46 }, (_, i): XY => {
      const a = turn - i * 0.13,
        d = 1 + i * 0.004 + ease(loose) * 0.9
      return [Math.cos(a) * (w + r * 0.42) * d, Math.sin(a) * (h + r * 0.3) * d - r * 0.14 * Math.cos(a)]
    })
    // Only the near half passes in front.
    let run2: XY[] = []
    const lay = () => {
      if (run2.length > 1) chain(c, run2, q, '#c9ccd6', K)
      run2 = []
    }
    loop.forEach((p, i) => {
      if (Math.sin(turn - i * 0.13) > 0.25 !== b.back) run2.push(p)
      else lay()
    })
    lay()
    const tip = loop[0]
    if (Math.sin(turn) > 0.25 !== b.back && q > 2) {
      c.save()
      c.translate(tip[0], tip[1])
      ink(c, star(8, q * 3, q * 3, 0.5, seed + beat), s.secondary, K, 2)
      c.restore()
    }
  },
}
