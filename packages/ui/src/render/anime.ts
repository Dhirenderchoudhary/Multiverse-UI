import {
  INK,
  blade,
  chunk,
  crescent,
  ease,
  glow,
  halftone,
  ink,
  lerp,
  noise,
  poly,
  puff,
  sector,
  strike,
  tau,
  twinkle,
  type Brush,
  type Paint,
  type XY,
} from './brush'
import { fist, heart, moon } from './props'
import type { PowerOf } from '../powers'
const K = INK.anime
type C = CanvasRenderingContext2D

/** The last drawing is cut at 0.88, so everything has to be off the page just before that. */
const LIFE = 0.85
const span = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)))
/** 0 until `from`, then speeds up and reaches 1 with the last drawing. */
const gone = (t: number, from = 0.3) => span(t, from, LIFE) ** 1.5
/** Progress of an attack that takes `ms`, however long the whole burst lasts. */
const hit = ({ t, s }: Brush, ms: number, wait = 0) => ease((t * s.duration * 1.3 - wait) / ms)
/** Reaches full size within `ms`, overshoots, and never quite stops growing. */
const swell = (b: Brush, ms = 130) => {
  const k = Math.min(1, (b.t * b.s.duration * 1.3) / ms) - 1
  return (1 + 2.7 * k ** 3 + 1.7 * k * k) * (0.94 + b.t * 0.2)
}
/** Drawings change on every held frame, so nothing repeats twice. */
const beatOf = ({ t, s }: Brush) => Math.floor((t * s.duration * 1.3) / 83)

/** A jagged plate behind the control. After `whole` it breaks into its own points, which fly off tumbling. */
function plate(
  b: Brush,
  n: number,
  rx: number,
  ry: number,
  inner: number,
  fill: string,
  whole = 0.3,
  id = 0,
  line = 2.6,
) {
  const { c, t, seed: base } = b,
    seed = base + id,
    k = swell(b),
    turn = t * 0.35 * (id % 2 ? -1 : 1)
  const at = (i: number): XY => {
    const a = ((i + (noise((i + n * 2) % (n * 2), seed) - 0.5) * 0.7) / (n * 2)) * tau + turn
    const j = (i + n * 2) % (n * 2)
    const far = i % 2 ? inner * (0.86 + noise(j, seed + 2) * 0.28) : 0.72 + noise(j, seed + 5) * 0.28
    return [Math.cos(a) * rx * k * far, Math.sin(a) * ry * k * far]
  }
  if (t < whole) {
    ink(c, poly(Array.from({ length: n * 2 }, (_, i) => at(i))), fill, K, line)
    return
  }
  const fly = span(t, whole, LIFE)
  for (let j = 0; j < n; j++) {
    const tip = at(j * 2),
      a = at(j * 2 - 1),
      d = at(j * 2 + 1)
    const root: XY = [(a[0] + d[0]) * 0.18, (a[1] + d[1]) * 0.18]
    const mx = (tip[0] + a[0] + d[0]) / 3,
      my = (tip[1] + a[1] + d[1]) / 3,
      l = Math.hypot(mx, my) || 1
    const far = ease(fly) * b.r * (0.35 + noise(j, seed + 7) * 0.75),
      size = (1 - fly) ** 0.75,
      spin = (noise(j, seed + 8) - 0.5) * 3.4 * fly
    if (size < 0.06) continue
    const co = Math.cos(spin) * size,
      si = Math.sin(spin) * size
    const place = ([x, y]: XY): XY => [
      mx + (mx / l) * far + (x - mx) * co - (y - my) * si,
      my + (my / l) * far + (x - mx) * si + (y - my) * co + fly * fly * b.r * 0.22,
    ]
    // The part under the label goes first.
    const core: XY = [lerp(root[0], (a[0] + d[0]) / 2, fly), lerp(root[1], (a[1] + d[1]) / 2, fly)]
    ink(c, poly([place(a), place(tip), place(d), place(core)]), fill, K, line * (0.5 + size * 0.5))
  }
}
/** Speed lines that shoot out and keep going, tail and all. */
function rays(b: Brush, n: number, w: number, color: string, wait = 0) {
  const { c, r, seed } = b
  c.fillStyle = color
  for (let i = 0; i < n; i++) {
    const a = ((i + noise(i, seed) * 0.8) / n) * tau,
      lag = wait + noise(i, seed + 4) * 0.12
    const head = ease(span(b.t, lag, lag + 0.3)),
      tail = span(b.t, lag + 0.08, lag + 0.62) ** 0.8
    if (head <= tail) continue
    const reach = 1 + noise(i, seed + 2) * 0.7,
      at = (k: number): XY => [
        Math.cos(a) * (b.w + 4 + b.r * reach * k),
        Math.sin(a) * (b.h + 4 + r * 0.85 * reach * k),
      ]
    c.fill(
      blade(
        [at(tail), at(lerp(tail, head, 0.7)), at(head)],
        (u) => w * (0.4 + noise(i, seed + 3)) * u * (2 - u * 1.6),
      ),
    )
  }
}
/** Clouds thrown out by the blow. They roll away and shrink to nothing. */
function smoke(b: Brush, n: number, tones: [string, string], low = 0.55, size = 1) {
  const { c, t, r, w, h, seed } = b
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1)) * Math.PI * (1 + low) - (Math.PI * low) / 2 + (noise(i, seed + 3) - 0.5) * 0.3
    const far = ease(t * 2.2) * (0.42 + noise(i, seed + 1) * 0.5)
    const x = Math.cos(a) * (w * 0.92 + r * far * 1.25),
      y = Math.sin(a) * (h + r * far) - r * 0.55 * t * t * 1.4
    const grow = hit(b, 110) * (1 - gone(t, 0.14 + noise(i, seed + 2) * 0.2))
    puff(c, x, y, (15 + noise(i, seed) * 17) * size * grow, tones[0], tones[1], K, seed + i + t * 3)
  }
}
/** Tongues of flame that rise around the control, then tear off its base and stream upward. */
function aura(b: Brush, tones: string[], tall: number, line = K, from = 0.42) {
  const { c, r, t, w, h, seed } = b
  const beat = beatOf(b),
    leave = gone(t, from),
    up = swell(b, 150) * (1 - leave * 0.45)
  tones.forEach((tone, layer) => {
    const k = 1 - layer * 0.24,
      n = 11,
      thin = k * (1 - leave * 0.75)
    const p = new Path2D()
    const x = (w + r * 0.52) * thin,
      // The bottom edge climbs past the top once the flame lets go.
      base = lerp(h + 20 * k, -h - r * tall * 0.9, leave),
      waist = lerp(0, base - 12, leave)
    p.moveTo(-x * 0.7, base)
    p.quadraticCurveTo(-x * 1.15, base - 10, -x, waist)
    for (let i = 0; i < n; i++) {
      const u0 = i / n,
        u1 = (i + 1) / n,
        tip = 1 - Math.abs(u0 + 0.5 / n - 0.5) * 1.5
      const height =
        (h + r * tall * (0.42 + tip * 0.72) * (0.38 + noise(i + beat * 3, seed + layer) * 0.98)) * k * up +
        r * tall * leave * 0.8
      const px = lerp(-x, x, u0 + 0.5 / n) * (1 - 0.13 * tip) + Math.sin(beat * 1.7 + i) * 8
      const dip = lerp(-h * 0.6 * up, base - r * 0.12, leave)
      p.quadraticCurveTo(lerp(-x, x, u0), lerp(-height * 0.55, base - 8, leave * 0.6), px, -height)
      p.quadraticCurveTo(
        lerp(-x, x, u1) - 3,
        lerp(-height * 0.5, base - 8, leave * 0.6),
        lerp(-x, x, u1),
        dip,
      )
    }
    p.quadraticCurveTo(x * 1.15, base - 10, x * 0.7, base)
    p.closePath()
    if (leave < 0.98) ink(c, p, tone, line, layer ? 0 : 2.4 * (1 - leave * 0.6))
  })
  // Loose licks go on after the body has gone.
  for (let i = 0; i < 7; i++) {
    const u = (t * 1.7 + noise(i, seed)) % 1,
      x = (noise(i, seed + 1) - 0.5) * 2 * (w + r * 0.55) + Math.sin(u * 7 + i) * 8,
      y = -h * 0.4 - u * r * tall * 1.5,
      q = (6 + noise(i, seed + 2) * 8) * Math.sin(u * Math.PI) * (1 - gone(t, 0.6))
    if (q < 1.5) continue
    const lick = new Path2D(
      `M${x} ${y + q}Q${x + q * 1.1} ${y - q * 0.2} ${x + q * 0.2} ${y - q * 2.2}Q${x - q * 1.1} ${y - q * 0.3} ${x} ${y + q}Z`,
    )
    ink(c, lick, tones[Math.min(1, tones.length - 1)], line, 1.5)
  }
}
/** A stroke that crosses the control and is gone again before it can be looked at. */
function slash(c: C, x: number, y: number, k: number, tilt: number, fill: string, w = 20) {
  if (k <= 0 || k >= 1) return
  const head = ease(k * 3.4),
    tail = span(k, 0.22, 1) ** 1.3
  if (head - tail < 0.02) return
  const line = Array.from({ length: 15 }, (_, i): XY => {
    const u = lerp(tail, head, i / 14)
    return [lerp(-x, x, u), lerp(y, -y, u) * tilt - Math.sin(u * Math.PI) * 14]
  })
  ink(
    c,
    blade(line, (u) => w * Math.sin(Math.PI * u) ** 1.2 * (1 - tail * 0.7)),
    fill,
    K,
    2,
  )
  c.fillStyle = '#fff'
  c.fill(blade(line, (u) => w * 0.32 * Math.sin(Math.PI * u) * (1 - tail)))
}
/** Lightning that jumps to a new place on every drawing. */
function crackle(
  b: Brush,
  n: number,
  near: number,
  far: number,
  wide: number,
  tones: [string, string, string],
  from = 0.4,
) {
  const { c, t, r, w, h, seed } = b,
    beat = beatOf(b),
    k = 1 - gone(t, from)
  for (let i = 0; i < n; i++) {
    const a = ((i + noise(i, seed + beat * 1.3) * 0.9) / n) * tau,
      bend = (noise(i, beat + seed + 2) - 0.5) * 0.7,
      push = r * 0.5 * t
    strike(
      c,
      [Math.cos(a) * (w * near + push), Math.sin(a) * (h * near + push * 0.8)],
      [
        Math.cos(a + bend) * (w + r * far * (0.7 + noise(i, beat) * 0.5)),
        Math.sin(a + bend) * (h + r * far * 0.85 * (0.7 + noise(i, beat) * 0.5)),
      ],
      wide * k,
      seed + i + beat,
      tones,
      5,
    )
  }
}

export const anime: Record<PowerOf<'anime'>, Paint> = {
  // A ball of wind that spins up, opens, and flings its own blades away.
  chakra: (b) => {
    const { c, t, r, s, w, h, seed } = b
    if (b.back) {
      const open = gone(t, 0.24),
        x = (w + r * 0.52) * swell(b, 110),
        y = (h + r * 0.56) * swell(b, 110)
      if (open < 0.97) {
        const ball = new Path2D()
        ball.ellipse(0, 0, x * (1 + open * 0.35), y * (1 + open * 0.35), 0, 0, tau)
        if (open > 0) ball.ellipse(0, 0, x * open * 1.34, y * open * 1.34, 0, 0, tau)
        ink(c, ball, '#bfeaff', K, 2.4)
      }
      for (let i = 0; i < 14; i++) {
        const a = i * 1.9 + t * 21,
          leave = span(t, 0.2 + (i % 5) * 0.05, LIFE),
          k = lerp(0.42, 0.96, (i % 4) / 3) + ease(leave) * (0.55 + noise(i, seed) * 0.6)
        const wide = (leave > 0 ? 17 : 11) * (1 - leave) ** 0.8
        if (wide < 1) continue
        const wind = crescent(x * k, y * k, a, a + lerp(2.1, 0.9, leave), wide)
        ink(c, wind, [s.primary, '#fff', '#59c4ff'][i % 3], K, leave > 0 ? 1.8 : 0)
      }
    } else {
      smoke(b, 8, ['#ffffff', '#c9dcff'], 0.35, 0.95)
      for (let i = 0; i < 7; i++) {
        // Leaves caught in the spin.
        const a = noise(i, seed) * tau + t * (6 + noise(i, seed + 2) * 4),
          d = 0.25 + ease(t * 1.3) * (0.6 + noise(i, seed + 1) * 0.6)
        const x = Math.cos(a) * (w + r * d),
          y = Math.sin(a) * (h + r * d * 0.8) - r * 0.4 * t,
          q = 10 * hit(b, 120) * (1 - gone(t, 0.45)),
          turn = t * 13 + i * 2
        if (q < 1) continue
        c.save()
        c.translate(x, y)
        c.rotate(turn)
        c.scale(1, 0.35 + Math.abs(Math.cos(turn)) * 0.65)
        ink(
          c,
          new Path2D(`M${-q} 0Q0 ${-q} ${q * 1.3} 0Q0 ${q} ${-q} 0Z`),
          i % 3 ? '#58b947' : s.secondary,
          K,
          1.6,
        )
        c.restore()
      }
    }
  },
  'dragon-ball': (b) => {
    const { c, t, r, s, w, h, seed } = b
    if (b.back) {
      glow(c, w + r, h + r, s.secondary, 0.6 * s.glow * (1 - t / LIFE))
      // The ground wave of the take-off.
      for (let i = 0; i < 2; i++) {
        const k = span(t, i * 0.14, 0.5 + i * 0.14)
        if (k <= 0 || k >= 1) continue
        const x = (w * 0.6 + r * 1.35 * ease(k)) * 1.05,
          ring = new Path2D()
        ring.ellipse(0, h + 16, x, x * 0.2, 0, 0, tau)
        ring.ellipse(0, h + 16, x * (0.72 + k * 0.27), x * 0.2 * (0.6 + k * 0.38), 0, 0, tau)
        ink(c, ring, i ? '#fff' : s.secondary, K, 2.2 * (1 - k * 0.6))
      }
      aura(b, [s.primary, s.secondary, '#fffbd6'], 1.1)
    } else {
      for (let i = 0; i < 10; i++) {
        const lag = noise(i, seed + 3) * 0.16,
          u = span(t, lag, LIFE)
        const x = (i / 9 - 0.5) * (w * 2 + r * 1.3) * (1 + u * 0.15),
          y = h + 24 - u ** 1.5 * r * (1 + noise(i, seed) * 1.1)
        if (u <= 0 || (Math.abs(x) < w && y < h + 6)) continue
        chunk(
          c,
          x,
          y,
          (4 + noise(i, seed + 1) * 6) * (1 - u ** 3),
          t * 7 + i,
          ['#fff6dc', '#d9a45e', '#8c5a2c'],
          K,
        )
      }
      crackle(b, 4, 1.05, 0.5, 8, [K, '#8fe6ff', '#fff'], 0.3)
    }
  },
  // Red and blue fly in from both sides, meet, and what they make tears itself apart.
  'jujutsu-kaisen': (b) => {
    const { c, t, s, r, w, h } = b
    const x = w + r * 0.62,
      y = h + r * 0.58
    if (b.back) {
      const meet = hit(b, 150),
        spin = t * 9
      if (meet < 0.97)
        for (const [d, color] of [
          [-1, '#1c6cff'],
          [1, s.secondary],
        ] as const) {
          const orb = new Path2D()
          orb.ellipse(d * x * 1.3 * (1 - meet), 0, x * 0.5, y * 0.66, 0, 0, tau)
          ink(c, orb, color, K, 2.4)
        }
      else {
        plate(b, 16, x * 1.12, y * 1.12, 0.7, s.primary, 0.32)
        // The two halves keep chasing each other around the rim, further out each time.
        const out = gone(t, 0.3),
          far = 0.82 + t * 0.75
        for (const [d, color] of [
          [0, '#1c6cff'],
          [Math.PI, s.secondary],
        ] as const)
          for (let j = 0; j < 2; j++)
            ink(
              c,
              crescent(
                x * (far + j * 0.16),
                y * (far + j * 0.16),
                spin + d - j * 0.8,
                spin + d + 1.5 - j,
                (17 - j * 6) * (1 - out),
              ),
              color,
              K,
              2,
            )
      }
      crackle(b, 7, 0.75, 1.05, 17, [s.secondary, '#0d0716', '#0d0716'])
    } else crackle(b, 3, 1, 0.55, 10, [s.secondary, '#0d0716', '#fff'], 0.3)
  },
  // One ribbon of water runs around the control twice and pours off the page.
  'demon-slayer': (b) => {
    const { c, t, r, w, h, s, seed } = b
    const u = t / LIFE,
      head = 2.6 + ease(u * 1.25) * tau * 1.75,
      tail = 2.6 + u ** 1.7 * tau * 1.75
    const spread = 0.42 + u * 0.42,
      x = w + r * spread,
      y = h + r * spread * 0.86,
      n = 46
    const at = (a: number, k = 1): XY => {
      const lap = 1 + (a - head) * 0.018
      return [Math.cos(a) * x * k * lap, Math.sin(a) * y * k * lap]
    }
    c.save()
    c.rotate(-0.16 + u * 0.12)
    const fat = 40 * Math.min(1, (1 - u) * 2.4)
    // The near side of the ring passes in front, so it is drawn in short runs on each layer.
    const runs: number[][] = []
    let run: number[] = []
    for (let i = 0; i <= n; i++) {
      const a = lerp(tail, head, i / n)
      if (Math.sin(a) > 0.5 !== b.back) run.push(a)
      else if (run.length) {
        runs.push(run)
        run = []
      }
    }
    if (run.length) runs.push(run)
    const wide = (a: number) => {
      const v = (a - tail) / (head - tail || 1)
      return (
        Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.02)) ** 0.7 * (0.75 + Math.sin(a * 5 - t * 30) * 0.12)
      )
    }
    for (const [k, size, tone, line] of [
      [1, 1, '#0b3f8f', 2.4],
      [1.03, 0.64, s.primary, 0],
      [1.07, 0.28, s.secondary, 0],
    ] as const)
      for (const part of runs)
        if (part.length > 2)
          ink(
            c,
            blade(
              part.map((a) => at(a, k)),
              (v) => fat * size * (b.back ? 1 : 0.62) * wide(lerp(part[0], part[part.length - 1], v)),
            ),
            tone,
            K,
            line,
          )
    // Curled foam rides the outer edge and drops off as spray.
    for (let i = 0; i < 13; i++) {
      const a = lerp(tail, head, (i + 0.6) / 13)
      if (Math.sin(a) > 0.5 === b.back) continue
      const q = (5 + noise(i, seed) * 8) * wide(a) * Math.min(1, (1 - u) * 2.2),
        [px, py] = at(a, 1.17)
      if (q < 1.2) continue
      c.beginPath()
      c.arc(px, py, q, 0, tau)
      c.fillStyle = '#fff'
      c.fill()
      c.strokeStyle = K
      c.lineWidth = 1.8
      c.beginPath()
      c.arc(px, py, q, a - 2.4, a + 1.7)
      c.arc(px + q * 0.2, py, q * 0.45, a + 1.7, a - 1.6, true)
      c.stroke()
    }
    c.restore()
    if (!b.back)
      for (let i = 0; i < 12; i++) {
        const born = 0.08 + noise(i, seed + 5) * 0.4,
          k = span(t, born, born + 0.36)
        if (k <= 0 || k >= 1) continue
        const a = noise(i, seed + 6) * tau,
          px = Math.cos(a) * (w + r * (0.5 + k * 0.6)),
          py = Math.sin(a) * (h + r * (0.45 + k * 0.35)) + k * k * r * 0.7,
          q = (3 + noise(i, seed + 7) * 4) * (1 - k * 0.7)
        const drop = new Path2D()
        drop.ellipse(px, py, q * 0.75, q * 1.25, 0, 0, tau)
        ink(c, drop, i % 2 ? s.secondary : '#fff', K, 1.5)
      }
  },
  // The punch lands, the page cracks, and the blast rolls outward until nothing is left of it.
  'one-piece': (b) => {
    const { c, t, w, h, r, s, seed } = b
    if (b.back) {
      rays(b, 46, 6, K)
      rays(b, 22, 7, s.primary, 0.2)
      // A hard ring of air ahead of the debris.
      const k = span(t, 0.03, 0.6)
      if (k > 0 && k < 1) {
        const d = 0.5 + ease(k) * 1.15
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * tau + seed + t * 1.5
          ink(
            c,
            crescent(w + r * d, h + r * d * 0.86, a, a + 1.25, 15 * (1 - k)),
            '#fff',
            K,
            2 * (1 - k * 0.5),
          )
        }
      }
      plate(b, 15, w + r * 0.72, h + r * 0.66, 0.78, s.secondary, 0.2)
      plate(b, 11, w + r * 0.46, h + r * 0.4, 0.8, s.primary, 0.27, 1, 2)
      crackle(b, 6, 0.9, 1, 14, [s.primary, '#160a18', '#160a18'], 0.3)
    } else smoke(b, 9, ['#ffffff', '#ffd9cf'], 0.1, 1.05)
  },
  // Lightning, then two crossed cuts, then steam that keeps climbing.
  'attack-on-titan': (b) => {
    const { c, r, t, s, w, h, seed } = b
    const beat = beatOf(b)
    if (b.back) {
      const bolt = 1 - span(t, 0.04, 0.34)
      for (let i = 0; i < 3; i++)
        strike(
          c,
          [(i - 1) * 40 + (noise(i, beat) - 0.5) * 50, -h - r * 1.7],
          [(i - 1) * w * 0.7, h],
          (i === 1 ? 36 : 18) * bolt,
          seed + i + beat,
          [K, '#ffd75a', '#fff'],
          7,
        )
      for (let i = 0; i < 16; i++) {
        const born = noise(i, seed + 4) * 0.3,
          k = span(t, born, Math.min(LIFE, born + 0.6))
        if (k <= 0 || k >= 1) continue
        const x = (i / 15 - 0.5) * (w * 2 + r) + Math.sin(k * 5 + i) * 12,
          y = h + 12 - ease(k) * r * (0.9 + noise(i, seed) * 1)
        puff(
          c,
          x,
          y,
          (15 + noise(i, seed + 1) * 17) * Math.sin(Math.min(1, k * 1.15 + 0.12) * Math.PI) ** 0.7,
          '#fffaf0',
          s.secondary,
          K,
          i + seed + k * 2,
        )
      }
    } else {
      const out = hit(b, 90),
        reel = span(t, 0.2, 0.5) ** 1.6
      if (reel < 1)
        for (const d of [-1, 1]) {
          const end = (k: number): XY => [d * (w * 0.9 + k * r * 1.3), h * 0.2 - k * r * 0.95]
          const cable = Array.from({ length: 10 }, (_, i): XY => {
            const v = lerp(reel, out, i / 9),
              [x, y] = end(v)
            return [x, y + Math.sin(v * Math.PI + t * 40) * 16 * (1 - out * 0.7)]
          })
          ink(
            c,
            blade(cable, () => 2.6),
            '#c9d2d8',
            K,
            1.2,
          )
          const [x, y] = end(out)
          ink(
            c,
            poly([
              [x + d * 12, y - 10],
              [x - d * 5, y - 5],
              [x + d * 3, y + 6],
            ]),
            '#eef3f5',
            K,
            1.6,
          )
        }
      const x = w + r * 0.62,
        y = h + r * 0.5
      slash(c, x, y, span(t, 0.1, 0.5), 1, '#e8f1f4', 18)
      slash(c, x, y, span(t, 0.2, 0.62), -1, '#e8f1f4', 18)
      slash(c, x * 1.15, y * 0.4, span(t, 0.34, 0.76), 1, '#e8f1f4', 13)
    }
  },
  // A black crescent tears across, leaves, and the air closes behind it.
  bleach: (b) => {
    const { c, t, w, h, r, s, seed } = b
    if (b.back) {
      const run = hit(b, 170),
        leave = span(t, 0.26, LIFE)
      c.save()
      c.rotate(-0.42)
      c.translate(ease(leave) * r * 1.15, 0)
      const from = -1.75,
        to = 1.75,
        k = 1 + leave * 0.3
      for (const [q, fat, tone] of [
        [1, 66, s.secondary],
        [0.98, 52, '#0c0910'],
        [0.9, 12, '#fff'],
      ] as const) {
        const wide = fat * (1 - leave) ** 0.8
        if (wide > 1)
          ink(
            c,
            crescent(
              (w + r * 0.62) * q * k,
              (h + r * 0.78) * q * k,
              lerp(from, to * 0.5, leave * 0.6),
              lerp(from, to, run),
              wide,
              0.9,
            ),
            tone,
            K,
            0,
          )
      }
      c.restore()
      // What it cut turns to black rags on the wind.
      for (let i = 0; i < 20; i++) {
        const born = noise(i, seed + 3) * 0.22,
          k = span(t, born, LIFE)
        if (k <= 0) continue
        const a = -2.9 + (i / 19) * 4.6,
          d = 0.45 + ease(k) * (0.6 + noise(i, seed) * 0.7),
          x = Math.cos(a) * (w + r * d) + k * 34,
          y = Math.sin(a) * (h + r * d * 0.8) - k * 12,
          q = (10 + noise(i, seed + 1) * 13) * (1 - k) ** 0.8,
          e = a + k * (noise(i, seed + 2) - 0.5) * 5
        if (q < 1.2) continue
        c.fillStyle = i % 4 ? '#0c0910' : s.secondary
        c.fill(
          blade(
            [
              [x - Math.cos(e) * q, y - Math.sin(e) * q],
              [x + Math.sin(e) * q * 0.4, y - Math.cos(e) * q * 0.4],
              [x + Math.cos(e) * q * 1.6, y + Math.sin(e) * q * 1.6],
            ],
            (u) => q * 0.8 * (1 - u) * (0.3 + u * 3),
          ),
        )
      }
    } else {
      slash(c, w + r * 1.05, h + r * 0.42, span(t, 0, 0.42), 1, '#0c0910', 17)
      slash(c, w + r * 0.8, h + r * 0.16, span(t, 0.2, 0.56), -0.8, s.secondary, 8)
      const k = span(t, 0.04, 0.4)
      if (k > 0 && k < 1)
        ink(c, twinkle(w * 0.75, -h * 0.7, 40 * Math.sin(k * Math.PI)), '#fff', s.secondary, 1.8)
    }
  },
  // The shadow climbs, opens its eyes one pair at a time, and goes back down as sparks.
  'solo-leveling': (b) => {
    const { c, r, t, s, w, h, seed } = b
    if (b.back) {
      glow(c, w + r, h + r * 0.9, s.primary, 0.7 * s.glow * (1 - t / LIFE))
      // It pools on the floor first.
      const pool = hit(b, 220) * (1 - gone(t, 0.5))
      if (pool > 0.03) {
        const p = new Path2D(),
          beat = beatOf(b)
        for (let i = 0; i <= 30; i++) {
          const a = (i / 30) * tau,
            wob = 1 + Math.sin(a * 6 + beat) * 0.07,
            x = Math.cos(a) * (w + r * 0.95) * pool * wob,
            y = h + 14 + Math.sin(a) * 15 * pool * wob
          if (i) p.lineTo(x, y)
          else p.moveTo(x, y)
        }
        ink(c, p, '#0b0520', s.primary, 2)
      }
      aura(b, ['#140a33', '#3a14a0', s.primary], 1.1, s.secondary, 0.26)
      ;[
        [-w - r * 0.3, -2],
        [w + r * 0.3, -6],
        [-w - r * 0.12, -h - r * 0.16],
        [w + r * 0.12, -h - r * 0.2],
      ].forEach(([x, y0], i) => {
        const k = span(t, 0.1 + i * 0.07, 0.62 + i * 0.05)
        if (k <= 0 || k >= 1) return
        const open = Math.sin(k * Math.PI) ** 0.5,
          y = y0 - k * r * 0.2
        for (const d of [-1, 1]) {
          c.fillStyle = '#e9dcff'
          c.fill(
            poly([
              [x + d * 3, y + 4 * open],
              [x + d * 17, y - 8 * open],
              [x + d * 12, y + 7 * open],
            ]),
          )
        }
      })
    } else {
      const k = hit(b, 120),
        away = span(t, 0.34, 0.74) ** 1.6,
        blink = beatOf(b) % 5 !== 3
      const x = w + 10 + 13 * k + away * r * 0.8,
        y = h + 8 + 11 * k + away * r * 0.4,
        arm = 1 - away
      if (blink && arm > 0.04)
        for (const [color, width] of [
          ['#0d1b4a', 6.5],
          ['#7fe0ff', 2.6],
        ] as const) {
          c.strokeStyle = color
          c.lineWidth = width * (0.4 + arm * 0.6)
          for (const dx of [-1, 1])
            for (const dy of [-1, 1])
              c.stroke(new Path2D(`M${dx * (x - 26 * arm)} ${dy * y}H${dx * x}V${dy * (y - 17 * arm)}`))
        }
      for (let i = 0; i < 18; i++) {
        const born = noise(i, seed + 4) * 0.4,
          u = span(t, born, LIFE)
        if (u <= 0) continue
        const px = (noise(i, seed) - 0.5) * (w * 2 + r * 1.4) + Math.sin(u * 6 + i) * 9,
          py = h + 26 - u * r * (0.8 + noise(i, seed + 1) * 1.3),
          q = (3 + noise(i, seed + 2) * 5) * Math.sin(Math.min(1, u + 0.1) * Math.PI)
        if (q < 0.8 || (Math.abs(px) < w && Math.abs(py) < h)) continue
        ink(
          c,
          poly([
            [px, py - q * 1.4],
            [px + q, py],
            [px, py + q * 1.4],
            [px - q, py],
          ]),
          s.secondary,
          K,
          1,
        )
      }
    }
  },
  // A full smash. Two walls of air leave to the sides and take the rubble with them.
  'my-hero-academia': (b) => {
    const { c, t, r, w, h, s, seed } = b
    if (b.back) {
      rays(b, 34, 9, s.primary)
      plate(b, 13, w + r * 0.8, h + r * 0.72, 0.58, '#fff', 0.2)
      plate(b, 10, w + r * 0.54, h + r * 0.46, 0.62, s.secondary, 0.26, 1, 1.6)
      const go = ease(t * 1.5)
      for (const d of [0, Math.PI])
        for (let j = 0; j < 3; j++) {
          const k = span(t, j * 0.08, LIFE)
          ink(
            c,
            crescent(
              w + r * (0.42 + go * (1.15 - j * 0.25)),
              h + r * (0.4 + go * 0.6),
              d - 0.8,
              d + 0.8,
              (19 - j * 5) * (1 - k),
            ),
            j % 2 ? '#fff' : '#d7fff1',
            K,
            2 * (1 - k * 0.6),
          )
        }
    } else {
      crackle(b, 6, 0.98, 0.75, 11, [K, '#2bea8c', '#fff'], 0.34)
      for (let i = 0; i < 9; i++) {
        const k = span(t, noise(i, seed + 5) * 0.08, LIFE),
          d = i % 2 ? 1 : -1
        chunk(
          c,
          d * (w + r * (0.15 + ease(k) * (0.7 + noise(i, seed) * 0.8))),
          (noise(i, seed + 1) - 0.5) * h * 2 -
            Math.sin(k * Math.PI) * r * 0.5 * noise(i, seed + 2) +
            k * k * r * 0.5,
          (4 + noise(i, seed + 3) * 6) * (1 - k ** 2.4),
          k * 11 * d + i,
          ['#fff', '#9fd8c0', '#3f7a63'],
          K,
        )
      }
    }
  },
  // The chain runs, throws sparks, comes off its bar and whips away.
  'chainsaw-man': (b) => {
    const { c, r, t, s, w, h, seed } = b
    if (b.back) {
      plate(b, 14, w + r * 0.78, h + r * 0.68, 0.56, s.primary, 0.26)
      const n = 26,
        whip = span(t, 0.34, LIFE),
        links = Math.round(n * (1 - whip ** 1.3)),
        grow = 1 + ease(whip) * 0.7,
        x = (w + r * 0.42) * swell(b, 100) * grow,
        y = (h + r * 0.4) * swell(b, 100) * grow
      const turn = t * 17,
        from = turn,
        to = turn + (links / n) * tau
      if (links > 1) {
        c.lineCap = 'round'
        for (const [color, width] of [
          [K, 17],
          ['#c3cad3', 11],
        ] as const) {
          c.strokeStyle = color
          c.lineWidth = width * (1 - whip * 0.5)
          c.beginPath()
          c.ellipse(0, 0, x, y, 0, from, whip > 0 ? to : from + tau)
          c.stroke()
        }
      }
      for (let i = 0; i < links; i++) {
        const a = from + (i / n) * tau,
          q = 14 * (1 - whip * 0.4)
        c.save()
        c.translate(Math.cos(a) * x, Math.sin(a) * y)
        c.rotate(Math.atan2(Math.cos(a) * y, -Math.sin(a) * x))
        ink(
          c,
          poly([
            [-q * 0.6, -3],
            [q * 0.7, -q * 1.5],
            [q * 0.55, -3],
          ]),
          '#fff',
          K,
          1.6,
        )
        c.restore()
      }
    } else {
      // A torn cut. The saw goes in, and the tear runs after it.
      const head = hit(b, 160),
        tail = span(t, 0.18, 0.62) ** 1.4,
        beat = beatOf(b)
      if (head - tail > 0.03)
        ink(
          c,
          blade(
            Array.from({ length: 23 }, (_, i): XY => {
              const u = lerp(tail, head, i / 22)
              return [
                lerp(-w - r * 0.7, w + r * 0.7, u),
                lerp(h + r * 0.4, -h - r * 0.4, u) + ((i + beat) % 2 ? 6 : -6),
              ]
            }),
            (u) => 15 * Math.sin(Math.PI * u) * (1 - tail * 0.6),
          ),
          s.secondary,
          K,
          2,
        )
      // Sparks stream from the bite for as long as the chain runs.
      for (let i = 0; i < 26; i++) {
        const born = noise(i, seed + 5) * 0.5,
          k = span(t, born, born + 0.3)
        if (k <= 0 || k >= 1) continue
        const a = -0.55 + (noise(i, seed) - 0.5) * 1.5,
          d = k * r * (0.8 + noise(i, seed + 1) * 0.9),
          x = w * 0.8 + Math.cos(a) * d,
          y = -h * 0.8 + Math.sin(a) * d + 130 * k * k,
          e = Math.atan2(Math.sin(a) * r + 260 * k, Math.cos(a) * r)
        ink(
          c,
          blade(
            [
              [x, y],
              [x - Math.cos(e) * 22, y - Math.sin(e) * 22],
            ],
            (u) => 7 * (1 - u) * (1 - k * 0.6),
          ),
          i % 2 ? s.secondary : '#fff3b8',
          K,
          0.9,
        )
      }
    }
  },
  // Gum. It bulges, throws out strands, and they all come back at different times.
  'hunter-x-hunter': (b) => {
    const { c, t, r, w, h, s, seed } = b
    const u = t / LIFE
    if (b.back) {
      for (let i = 0; i < 9; i++) {
        // A strand flies out, sticks for a moment, then snaps home.
        const born = noise(i, seed + 3) * 0.4,
          k = span(t, born, born + 0.36)
        if (k <= 0 || k >= 1) continue
        const a = ((i + noise(i, seed) * 0.7) / 9) * tau,
          far = k < 0.25 ? ease(k * 4) : 1 - span(k, 0.5, 1) ** 3,
          sag = Math.sin(t * 34 + i) * 12 * far
        const tip: XY = [Math.cos(a) * (w + r * 1.25 * far), Math.sin(a) * (h + r * 1.05 * far)]
        ink(
          c,
          blade(
            [
              [Math.cos(a) * w * 0.6, Math.sin(a) * h * 0.6],
              [tip[0] * 0.72 - Math.sin(a) * sag, tip[1] * 0.72 + Math.cos(a) * sag],
              tip,
            ],
            (v) => 15 - v * 11,
          ),
          s.primary,
          K,
          2,
        )
        const blob = new Path2D(),
          q = 5 + 5 * far
        blob.ellipse(tip[0], tip[1], q * 1.25, q, a, 0, tau)
        ink(c, blob, '#ff8fd6', K, 1.8)
      }
      const thin = 1 - gone(t, 0.4)
      for (const [k, tone, line] of [
        [1, '#ffd3f0', s.primary],
        [0.72, '#ffffff', s.secondary],
      ] as const) {
        if (thin < 0.05) break
        const p = new Path2D(),
          n = 40,
          wild = 0.05 + (1 - u) * 0.1
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * tau,
            wob = 1 + Math.sin(a * 5 + t * 26) * wild + Math.sin(a * 3 - t * 17) * wild
          const x = Math.cos(a) * (w * lerp(0.4, 1, thin) + r * 0.72 * k * thin) * wob * swell(b, 140),
            y = Math.sin(a) * (h * lerp(0.4, 1, thin) + r * 0.62 * k * thin) * wob * swell(b, 140)
          if (i) p.lineTo(x, y)
          else p.moveTo(x, y)
        }
        ink(c, p, tone, line, 2.6)
      }
      c.save()
      c.scale(1, (h + r * 0.4) / (w + r * 0.4))
      const x = w + r * (0.42 + u * 0.75)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * tau - t * 9,
          long = 0.62 * (1 - gone(t, 0.25))
        if (long > 0.04) ink(c, sector(x, x + 10, a, a + long), i % 2 ? s.primary : s.secondary, K, 1.6)
      }
      c.restore()
    }
    crackle(b, b.back ? 5 : 3, 1.02, b.back ? 1.05 : 0.6, b.back ? 13 : 8, [K, s.secondary, '#fff'], 0.35)
  },
  // Flowers open, drift off and fall, with a glint wherever you were not looking.
  'classic-anime': (b) => {
    const { c, r, s, t, w, h, seed } = b
    const x = w + r * 0.85,
      y = h + r * 0.72
    if (b.back) {
      rays(b, 26, 8, s.primary, 0.02)
      plate(b, 14, x * 1.12, y * 1.12, 0.84, '#ffc3d5', 0.24)
      plate(b, 14, x * 0.86, y * 0.84, 0.84, '#fff3f7', 0.2, 1, 1.4)
      if (t < 0.24) {
        const disc = new Path2D()
        disc.ellipse(0, 0, x * 0.84, y * 0.82, 0, 0, tau)
        halftone(c, disc, x * 0.84, y * 0.82, '#ff8fb0', 9, 0.3 + t * 1.4)
      }
      for (let i = 0; i < 10; i++) {
        const born = (i % 5) * 0.035,
          u = span(t, born, LIFE)
        if (u <= 0) continue
        const a = (i / 10) * tau + 0.3 + u * 0.7,
          d = lerp(0.35, 1.25, ease(u * 1.2)) * (0.75 + noise(i, seed + 1) * 0.35),
          q = (12 + noise(i, seed) * 11) * Math.min(1, u * 7) * (1 - span(u, 0.5, 1) ** 1.6)
        if (q < 1.5) continue
        c.save()
        c.translate(Math.cos(a) * x * d + Math.sin(u * 7 + i) * 8, Math.sin(a) * y * d + u * u * r * 0.55)
        c.rotate(t * 5 * (i % 2 ? 1 : -1) + i)
        c.scale(1, 0.65 + Math.abs(Math.cos(t * 7 + i)) * 0.35)
        for (let j = 0; j < 5; j++) {
          c.rotate(tau / 5)
          const petal = new Path2D()
          petal.ellipse(q * 0.62, 0, q * 0.56, q * 0.4, 0, 0, tau)
          ink(c, petal, i % 2 ? '#fff' : '#ffb7ca', K, 1.3)
        }
        c.beginPath()
        c.arc(0, 0, q * 0.3, 0, tau)
        c.fillStyle = s.secondary
        c.fill()
        c.restore()
      }
    } else
      for (let i = 0; i < 14; i++) {
        const born = 0.02 + (i / 14) * 0.52,
          k = span(t, born, born + 0.26)
        if (k <= 0 || k >= 1) continue
        const a = i * 2.4 + seed,
          d = 0.25 + noise(i, seed) * 0.55
        ink(
          c,
          twinkle(
            Math.cos(a) * (w + r * d),
            Math.sin(a) * (h + r * d),
            (i % 3 ? 13 : 25) * Math.sin(k * Math.PI),
          ),
          i % 2 ? s.secondary : '#fff',
          K,
          1.8,
        )
      }
  },
  // One. That is all it takes.
  'one-punch-man': (b) => {
    const { c, t, s, r, w, h } = b
    const punch = hit(b, 120),
      out = gone(t, 0.4)
    if (b.back) {
      plate(b, 15, w + r * 0.95, h + r * 0.85, 0.56, s.primary, 0.26)
      plate(b, 13, w + r * 0.55, h + r * 0.52, 0.6, '#fff', 0.2, 1)
      rays(b, 30, 9, K)
      smoke(b, 7, ['#ffffff', '#ffe9ae'], 0.4, 1.05)
      return
    }
    // The air it pushed out of the way.
    for (let i = 0; i < 3; i++) {
      const k = span(t, i * 0.07, 0.46 + i * 0.12)
      if (k <= 0 || k >= 1) continue
      const x = w + r * (0.35 + i * 0.35 + ease(k) * 1.5),
        y = (h * 0.7 + r * 0.7) * (0.35 + ease(k) * 0.8)
      const ring = new Path2D()
      ring.ellipse(x, 0, y * 0.3, y, 0, 0, tau)
      ring.ellipse(x, 0, y * 0.3 * (0.6 + k * 0.38), y * (0.78 + k * 0.21), 0, 0, tau)
      ink(c, ring, i === 1 ? s.primary : '#fff', K, 2.4 * (1 - k * 0.6))
    }
    const size = r * 0.38 * (1.35 - punch * 0.35) * (1 - out)
    fist(c, w + r * (0.1 + punch * 0.78) - out * r * 0.5, 0, size, 0, s.secondary, K, '#fff')
  },
  // Too many fists to count. A new set on every drawing.
  jojo: (b) => {
    const { c, t, s, r, w, h, seed } = b
    const beat = beatOf(b),
      calm = gone(t, 0.55)
    if (b.back) {
      plate(b, 18, w + r * 0.98, h + r * 0.9, 0.72, s.primary, 0.4)
      plate(b, 14, w + r * 0.6, h + r * 0.56, 0.66, s.secondary, 0.34, 1)
      rays(b, 22, 7, K, 0.05)
    }
    const n = b.back ? 9 : 3
    for (let i = 0; i < n; i++) {
      if (noise(i, beat + seed) < calm * 1.2) continue
      const a = b.back
          ? ((i + noise(i, beat * 1.7 + seed) * 0.9) / n) * tau
          : [-2.45, -0.72, 0.68][i] + (noise(i, beat + seed + 2) - 0.5) * 0.4,
        d = 0.42 + noise(i, beat * 2.3 + seed + 4) * 0.5
      const x = Math.cos(a) * (w + r * d),
        y = Math.sin(a) * (h + r * d * 0.9),
        aim = Math.atan2(y, x),
        q = r * (b.back ? 0.2 : 0.15) * (0.8 + noise(i, beat + seed) * 0.5) * (1 - calm * 0.5)
      c.fillStyle = i % 2 ? '#fff' : s.secondary
      c.fill(
        blade(
          [
            [x * 0.4, y * 0.4],
            [x, y],
          ],
          (u) => q * 1.7 * u,
        ),
      )
      fist(c, x, y, q, aim, i % 2 ? '#d9b3ff' : '#ffd9a0', K, s.primary)
      if (i % 3 === 0) {
        c.save()
        c.translate(x + Math.cos(aim) * q * 1.4, y + Math.sin(aim) * q * 1.4)
        ink(c, twinkle(0, 0, q * 1.5), '#fff', K, 2)
        c.restore()
      }
    }
  },
  // The circle first. Then the ground remembers a different shape.
  'fullmetal-alchemist': (b) => {
    const { c, t, s, r, w, h, seed } = b
    const x = w + r * 0.8,
      y = h + r * 0.68,
      draw = hit(b, 190),
      out = gone(t, 0.42)
    if (b.back) {
      glow(c, x * 1.2, y * 1.2, s.secondary, 0.9 * s.glow * (1 - t / LIFE))
      if (out < 0.96) {
        const lines = new Path2D(),
          turn = t * 1.6,
          full = tau * Math.min(0.9999, draw)
        const spot = (a: number, k: number): XY => [Math.cos(a) * x * k, Math.sin(a) * y * k]
        for (const k of [1, 0.88, 0.5]) {
          lines.moveTo(...spot(turn, k))
          lines.ellipse(0, 0, x * k, y * k, 0, turn, turn + full)
        }
        for (const [n, skip, k, way] of [
          [6, 2, 0.88, 1],
          [4, 1, 0.5, -2],
        ])
          for (let i = 0; i < n; i++) {
            const a = way * turn + (i / n) * tau,
              e = a + (skip / n) * tau,
              [ax, ay] = spot(a, k),
              [bx, by] = spot(e, k)
            lines.moveTo(ax, ay)
            lines.lineTo(lerp(ax, bx, draw), lerp(ay, by, draw))
          }
        for (let i = 0; i < 6; i++) {
          const [px, py] = spot(turn + ((i + 0.5) / 6) * tau, 0.94)
          lines.moveTo(px + 7 * draw, py)
          lines.arc(px, py, 7 * draw, 0, tau)
        }
        c.lineJoin = 'round'
        for (const [tone, wide] of [
          [K, 9],
          [s.secondary, 5],
          ['#fff', 1.8],
        ] as const) {
          c.strokeStyle = tone
          c.lineWidth = wide * (1 - out)
          c.stroke(lines)
        }
      }
      // Pillars, square ones, because he is in a hurry.
      const n = 11
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (0.02 + (i / (n - 1)) * 0.96),
          up = hit(b, 160, 130 + noise(i, seed) * 90),
          fall = gone(t, 0.44 + noise(i, seed + 1) * 0.14)
        if (up <= 0 || fall >= 1) continue
        const px = -Math.cos(a) * (w + r * 0.62),
          foot = h + 12 + Math.sin(a) * 16,
          tall = r * (0.42 + noise(i, seed + 2) * 0.62) * up * (1 - fall),
          wide = 11 + noise(i, seed + 3) * 9
        if (tall < 4) continue
        const top = foot - tall
        ink(
          c,
          poly([
            [px - wide, foot],
            [px - wide, top],
            [px + wide, top],
            [px + wide, foot],
          ]),
          '#b7a58e',
          K,
          2,
        )
        ink(
          c,
          poly([
            [px - wide, top],
            [px - wide * 0.4, top - 8],
            [px + wide * 1.5, top - 8],
            [px + wide, top],
          ]),
          '#ece0cb',
          K,
          2,
        )
        ink(
          c,
          poly([
            [px + wide, foot],
            [px + wide, top],
            [px + wide * 1.5, top - 8],
            [px + wide * 1.5, foot - 6],
          ]),
          '#7c6a57',
          K,
          2,
        )
      }
      return
    }
    crackle(b, 7, 1.04, 0.72, 11, [K, s.secondary, '#fff'], 0.34)
    for (let i = 0; i < 9; i++) {
      const u = span(t, 0.36 + noise(i, seed + 5) * 0.12, LIFE),
        a = noise(i, seed + 6) * tau
      if (u <= 0) continue
      chunk(
        c,
        Math.cos(a) * (w + r * (0.4 + u * 0.7)),
        Math.sin(a) * (h + r * 0.4) - Math.sin(u * 3) * 34 + u * u * r * 0.7,
        (5 + noise(i, seed + 7) * 7) * (1 - u ** 2),
        t * 8 + i,
        ['#f2e8d6', '#b7a58e', '#6e5c4a'],
        K,
      )
    }
  },
  // A moon behind it, a ribbon round it, and hearts for no reason at all.
  'sailor-moon': (b) => {
    const { c, t, s, r, w, h, seed } = b
    const out = gone(t, 0.46),
      open = swell(b, 170)
    if (b.back) {
      glow(c, w + r, h + r, '#ffc4e4', 0.95 * s.glow * (1 - t / LIFE))
      const q = (h + r * 0.92) * open * (1 - out)
      if (q > 4) {
        c.save()
        c.rotate(-0.45 + t * 0.5)
        c.scale(1.12, 1)
        ink(c, moon(q), s.secondary, K, 2.6)
        c.restore()
        c.save()
        c.rotate(-0.45 + t * 0.5)
        c.scale(1.12, 1)
        c.translate(-q * 0.05, 0)
        c.fillStyle = '#fff6c9'
        c.fill(moon(q * 0.86))
        c.restore()
      }
      rays(b, 16, 6, s.primary, 0.04)
    }
    // The ribbon winds round the control, so half of it is always out of sight.
    const X = w + r * 0.72,
      Y = h + r * 0.3
    for (const [strand, tone] of [
      [0, s.primary],
      [Math.PI, '#fff'],
    ] as const) {
      const head = ease(span(t, 0, 0.32)),
        tail = span(t, 0.36, LIFE) ** 1.2
      let part: XY[] = []
      const lay = () => {
        if (part.length > 2)
          ink(
            c,
            blade(part, (u) => 13 * Math.sin(Math.PI * u) ** 0.35 * (1 - tail * 0.5)),
            tone,
            K,
            2,
          )
        part = []
      }
      for (let j = 0; j <= 60; j++) {
        const k = lerp(tail, head, j / 60),
          a = k * 13 + t * 7 + strand
        const near = Math.cos(a) > 0
        if (near === b.back || head - tail < 0.02) lay()
        else part.push([lerp(-X, X, k), Math.sin(a) * Y * (0.75 + 0.25 * Math.sin(k * Math.PI))])
      }
      lay()
    }
    const n = b.back ? 10 : 5
    for (let i = 0; i < n; i++) {
      const u = span(t, noise(i, seed) * 0.3, LIFE)
      if (u <= 0 || u >= 1) continue
      const a = ((i + noise(i, seed + 1) * 0.6) / n) * tau,
        d = 0.35 + ease(u) * 0.85,
        x = Math.cos(a) * (w + r * d),
        y = Math.sin(a) * (h + r * d * 0.8) - u * 30,
        q =
          (b.back ? 13 : 9) *
          Math.sin(Math.PI * Math.min(1, u * 1.1)) ** 0.6 *
          (0.7 + noise(i, seed + 2) * 0.6)
      if (q < 2 || (!b.back && Math.abs(y) < h + 6 && Math.abs(x) < w + 6)) continue
      ink(
        c,
        i % 2 ? heart(x, y, q) : twinkle(x, y, q * 1.7),
        i % 2 ? (i % 4 === 1 ? s.primary : '#ff9ccd') : i % 4 ? '#fff' : s.secondary,
        K,
        2,
      )
    }
  },
}
