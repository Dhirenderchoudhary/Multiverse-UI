import type { Settings, Gesture, Universe } from '../types'
export type Paint = (b: Brush) => void
export interface Brush {
  c: CanvasRenderingContext2D
  /** `true` while painting under the control, `false` while painting over it. */
  back: boolean
  s: Settings
  g: Gesture
  /** Progress from 0 to 1. Marvel and anime receive held frames, DC receives every frame. */
  t: number
  r: number
  /** Half width and half height of the control the burst surrounds. */
  w: number
  h: number
  seed: number
}
type C = CanvasRenderingContext2D
export type XY = readonly [number, number]

export const tau = Math.PI * 2
export const INK: Record<Universe, string> = { marvel: '#17120f', dc: '#04060d', anime: '#1f1a4a' }
export const PAPER = '#fffdf4'
/** Repeatable random number from 0 to 1, so a shape keeps its form between frames. */
export const noise = (i: number, seed = 1) => {
  const n = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453
  return n - Math.floor(n)
}
/** Overshoots past 1, then settles. */
export const pop = (t: number, over = 0.16) => {
  if (t >= over) return 1
  const k = t / over - 1
  return 1 + 2.7 * k ** 3 + 1.7 * k * k
}
export const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3
/** Stays at 0 until `from`, then accelerates to 1. Drives how a shape is eaten away. */
export const gone = (t: number, from = 0.45) => (t <= from ? 0 : Math.min(1, (t - from) / (1 - from)) ** 1.6)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export function ink(c: C, path: Path2D, fill: string | CanvasGradient, line: string, w = 2.4) {
  c.lineJoin = 'round'
  if (w > 0) {
    c.strokeStyle = line
    c.lineWidth = w * 2
    c.stroke(path)
  }
  c.fillStyle = fill
  c.fill(path, 'evenodd')
}
export function poly(points: readonly XY[]) {
  const p = new Path2D()
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))
  p.closePath()
  return p
}
/** Jagged comic burst. A `hole` above 0 opens it from the middle until only the tips are left. */
export function star(n: number, rx: number, ry: number, inner: number, seed: number, hole = 0) {
  const points: XY[] = []
  for (let i = 0; i < n * 2; i++) {
    const a = ((i + (noise(i, seed) - 0.5) * 0.7) / (n * 2)) * tau
    const k = i % 2 ? inner * (0.86 + noise(i, seed + 2) * 0.28) : 0.72 + noise(i, seed + 5) * 0.28
    points.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k])
  }
  const p = poly(points)
  if (hole > 0.02) p.ellipse(0, 0, rx * hole, ry * hole, 0, 0, tau)
  return p
}
/** A solid flash for the first beats, then loose shards and a shock front that thin out as they fly. */
export function blast(
  c: C,
  rx: number,
  ry: number,
  k: number,
  seed: number,
  fill: string,
  line: string,
  core = '#fffdf4',
  n = 18,
) {
  if (k <= 0 || k >= 1) return
  const small = Math.max(0.55, Math.min(1, innerWidth / 900))
  rx *= small
  ry *= small
  const heavy = Math.min(4, 1.6 + rx / 160)
  if (k < 0.24) {
    const q = 0.4 + 0.34 * ease(k / 0.24)
    ink(c, star(n, rx * q, ry * q, 0.6, seed), fill, line, heavy)
    ink(c, star(n, rx * q * 0.62, ry * q * 0.62, 0.62, seed + 1), core, line, 0)
    return
  }
  const u = (k - 0.24) / 0.76,
    far = ease(u)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * tau + seed
    const size = lerp(0.5, 1.04, far)
    const front = crescent(rx * size, ry * size, a, a + 1.7, rx * 0.1 * (1 - u) ** 1.4)
    ink(c, front, core, line, heavy * 0.6 * (1 - u))
  }
  for (let i = 0; i < n; i++) {
    const a = ((i + noise(i, seed) * 0.7) / n) * tau,
      near = lerp(0.36, 1, far) * (0.84 + noise(i, seed + 1) * 0.3),
      long = (0.2 + noise(i, seed + 2) * 0.36) * (1 - u * 0.7),
      at = (d: number): XY => [Math.cos(a) * rx * d, Math.sin(a) * ry * d]
    const wide = rx * (0.07 + noise(i, seed + 3) * 0.09) * (1 - u) ** 1.2
    if (wide < 1) continue
    const shard = blade([at(near), at(near + long * 0.3), at(near + long)], (q) => (q === 0.5 ? wide : 0))
    ink(c, shard, i % 4 ? fill : core, line, heavy * (1 - u * 0.6))
  }
}
/** A stroke with thickness, pointed wherever `width` returns 0. */
export function blade(points: readonly XY[], width: (u: number) => number) {
  const left: XY[] = [],
    right: XY[] = []
  const n = points.length - 1
  points.forEach(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)],
      [bx, by] = points[Math.min(n, i + 1)]
    const l = Math.hypot(bx - ax, by - ay) || 1,
      k = width(i / n) / 2
    left.push([x - ((by - ay) / l) * k, y + ((bx - ax) / l) * k])
    right.push([x + ((by - ay) / l) * k, y - ((bx - ax) / l) * k])
  })
  return poly([...left, ...right.reverse()])
}
export function crescent(rx: number, ry: number, from: number, to: number, w: number, sharp = 0.8) {
  const n = 26
  return blade(
    Array.from({ length: n + 1 }, (_, i): XY => {
      const a = lerp(from, to, i / n)
      return [Math.cos(a) * rx, Math.sin(a) * ry]
    }),
    (u) => w * Math.sin(Math.PI * u) ** sharp,
  )
}
export function bolt(a: XY, b: XY, w: number, seed: number, n = 6) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1]
  const points: XY[] = [a]
  for (let i = 1; i < n; i++) {
    // Mostly a long run with a few hard kinks. Even zigzags read as a saw, not as lightning.
    const k = i / n + (noise(i, seed) - 0.5) * (0.9 / n),
      off = (noise(i, seed + 3) - 0.5) * (i % 3 === 1 ? 0.34 : 0.12)
    points.push([a[0] + dx * k - dy * off, a[1] + dy * k + dx * off])
  }
  points.push(b)
  return blade(points, (u) => w * (1 - u) ** 0.75 + 0.4)
}
/** Lightning in three inks: outline, colour and a hot core. */
export function strike(c: C, a: XY, b: XY, w: number, seed: number, colors: [string, string, string], n = 6) {
  if (w < 0.8) return
  ink(c, bolt(a, b, w, seed, n), colors[1], colors[0], Math.min(2.2, 0.6 + w * 0.16))
  c.fillStyle = colors[2]
  c.fill(bolt(a, b, w * 0.38, seed, n))
}
export function sector(r0: number, r1: number, a0: number, a1: number) {
  const p = new Path2D()
  p.arc(0, 0, r1, a0, a1)
  p.arc(0, 0, r0, a1, a0, true)
  p.closePath()
  return p
}
export function wedges(n: number, r0: XY, r1: XY, w: number, seed: number) {
  const p = new Path2D()
  for (let i = 0; i < n; i++) {
    const a = ((i + noise(i, seed) * 0.8) / n) * tau,
      x = Math.cos(a),
      y = Math.sin(a)
    const near = 1 + noise(i, seed + 1) * 0.35,
      far = 0.7 + noise(i, seed + 2) * 0.3,
      k = w * (0.4 + noise(i, seed + 3))
    p.moveTo(x * r0[0] * near, y * r0[1] * near)
    p.lineTo(x * r1[0] * far - y * k, y * r1[1] * far + x * k)
    p.lineTo(x * r1[0] * far + y * k, y * r1[1] * far - x * k)
    p.closePath()
  }
  return p
}
/** Printed dots that swell toward the rim of `clip`. */
export function halftone(c: C, clip: Path2D, rx: number, ry: number, color: string, gap = 9, max = 0.6) {
  c.save()
  c.clip(clip, 'evenodd')
  c.beginPath()
  let row = 0
  for (let y = -ry; y <= ry; y += gap * 0.86, row++)
    for (let x = -rx + (row % 2) * gap * 0.5; x <= rx; x += gap) {
      const d = Math.hypot(x / rx, y / ry)
      const q = gap * max * (d - 0.25)
      if (d > 1.05 || q < 0.5) continue
      c.moveTo(x + q, y)
      c.arc(x, y, q, 0, tau)
    }
  c.fillStyle = color
  c.fill()
  c.restore()
}
/** Clusters of solid dots, the classic cosmic energy shorthand. */
export function krackle(c: C, rx: number, ry: number, n: number, seed: number, color: string, k = 1) {
  c.beginPath()
  for (let i = 0; i < n; i++) {
    const a = (i / n) * tau + noise(i, seed) * 0.6,
      d = 0.8 + noise(i, seed + 1) * 0.35
    const x = Math.cos(a) * rx * d,
      y = Math.sin(a) * ry * d,
      size = (5 + noise(i, seed + 2) * 10) * k
    for (let j = 0; j < 5; j++) {
      const e = j * 1.4 + noise(i + j, seed) * 2,
        q = j ? size * (0.62 - j * 0.1) : size,
        far = j ? size * (0.9 + j * 0.24) : 0
      if (q < 0.4) continue
      c.moveTo(x + Math.cos(e) * far + q, y + Math.sin(e) * far)
      c.arc(x + Math.cos(e) * far, y + Math.sin(e) * far, q, 0, tau)
    }
  }
  c.fillStyle = color
  c.fill()
}
/** Two-tone cel cloud with one shared outline. */
export function puff(
  c: C,
  x: number,
  y: number,
  r: number,
  fill: string,
  shade: string,
  line: string,
  seed = 1,
) {
  if (r < 1) return
  const blob = (grow: number, dx = 0, dy = 0) => {
    const p = new Path2D()
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * tau + seed,
        far = i < 6 ? r * 0.55 : 0
      const q = (i < 6 ? r * (0.36 + 0.2 * noise(i, seed)) : r * 0.6) + grow
      const px = x + dx + Math.cos(a) * far,
        py = y + dy + Math.sin(a) * far
      p.moveTo(px + q, py)
      p.arc(px, py, q, 0, tau)
    }
    return p
  }
  c.fillStyle = line
  c.fill(blob(2))
  c.fillStyle = shade
  c.fill(blob(0))
  c.save()
  c.clip(blob(0))
  c.fillStyle = fill
  c.fill(blob(0, -r * 0.17, -r * 0.22))
  c.restore()
}
const FACES: [number, number, number][] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
]
/** Tumbling block of debris, shaded per face. */
export function chunk(
  c: C,
  x: number,
  y: number,
  size: number,
  spin: number,
  tones: [string, string, string],
  line: string,
) {
  const ca = Math.cos(spin),
    sa = Math.sin(spin),
    cb = Math.cos(spin * 0.7 + 0.6),
    sb = Math.sin(spin * 0.7 + 0.6)
  const turn = ([px, py, pz]: number[]) => {
    const x1 = px * ca + pz * sa,
      z1 = pz * ca - px * sa
    return [x1, py * cb - z1 * sb, py * sb + z1 * cb]
  }
  for (const f of FACES) {
    const normal = turn(f)
    if (normal[2] <= 0.02) continue
    const u = [f[1], f[2], f[0]],
      v = [f[2], f[0], f[1]]
    const corners = [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ].map(([a, b]): XY => {
      const p = turn(f.map((k, i) => k + u[i] * a + v[i] * b))
      return [x + p[0] * size, y + p[1] * size]
    })
    const light = normal[0] * -0.4 - normal[1] * 0.8 + normal[2] * 0.3
    ink(c, poly(corners), tones[light > 0.45 ? 0 : light > 0 ? 1 : 2], line, 0.9)
  }
}
export function glow(c: C, rx: number, ry: number, color: string, alpha: number) {
  if (alpha <= 0) return
  c.save()
  c.scale(1, ry / rx)
  const g = c.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  c.globalAlpha *= Math.min(1, alpha)
  c.fillStyle = g
  c.beginPath()
  c.arc(0, 0, rx, 0, tau)
  c.fill()
  c.restore()
}
export function twinkle(x: number, y: number, r: number) {
  const p = new Path2D(),
    q = r * 0.14
  p.moveTo(x, y - r)
  p.quadraticCurveTo(x + q, y - q, x + r, y)
  p.quadraticCurveTo(x + q, y + q, x, y + r)
  p.quadraticCurveTo(x - q, y + q, x - r, y)
  p.quadraticCurveTo(x - q, y - q, x, y - r)
  p.closePath()
  return p
}
/** Lines and matter drawn inward while a control is held or restored. */
export function gather({ c, s, t, r, w, h, seed }: Brush) {
  const n = s.universe === 'dc' ? 10 : 22,
    k = 1 - ease(t)
  c.fillStyle = s.universe === 'dc' ? s.secondary : INK[s.universe]
  c.fill(wedges(n, [w * 1.1 + 8 + r * 0.2 * k, h * 1.1 + 8 + r * 0.2 * k], [w + r * k, h + r * k], 3, seed))
  if (s.universe === 'marvel') krackle(c, w + r * 0.6 * k, h + r * 0.6 * k, 9, seed, s.primary, k)
  if (s.universe === 'anime')
    for (let i = 0; i < 6; i++)
      chunk(
        c,
        (noise(i, seed) - 0.5) * (w * 2 + r),
        h + 14 - t * r * (0.4 + noise(i, seed + 1) * 0.7),
        3 + noise(i, seed + 2) * 4,
        t * 4 + i,
        ['#fff', s.secondary, s.primary],
        INK.anime,
      )
}
