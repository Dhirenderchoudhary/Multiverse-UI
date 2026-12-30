import type { EffectOptions, Power } from '../types'
import { arc, curve, kana, latin, marks, small, type Pt, type Stroke } from './glyphs'
import type { Backdrop, Look, Word } from './words'

const INK = '#16130f'
const PAPER = '#fffaf0'
const LINE = 24,
  BRUSH = 30,
  EDGE = 6,
  RIM = 5,
  DROP = [6, 8] as const,
  DEG = Math.PI / 180,
  TAU = Math.PI * 2

interface Box {
  x0: number
  y0: number
  x1: number
  y1: number
}
type Rnd = () => number
interface Ctx {
  f: Box
  b: Box
  rnd: Rnd
  bg: string
  dot: string
}

const num = (v: number) => String(Math.round(v * 10) / 10)
const pt = (p: Pt) => num(p[0]) + ' ' + num(p[1])
const line = (p: readonly Pt[], close = false) => 'M' + p.map(pt).join('L') + (close ? 'Z' : '')
const oval = (c: Pt, rx: number, ry = rx) =>
  `M${pt([c[0] - rx, c[1]])}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0Z`
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const mid = (b: Box): Pt => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]
const size = (b: Box): Pt => [b.x1 - b.x0, b.y1 - b.y0]
const empty = (): Box => ({ x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity })
function grow(b: Box, p: Pt, r = 0) {
  b.x0 = Math.min(b.x0, p[0] - r)
  b.y0 = Math.min(b.y0, p[1] - r)
  b.x1 = Math.max(b.x1, p[0] + r)
  b.y1 = Math.max(b.y1, p[1] + r)
}
const ring = (c: Pt, rx: number, ry: number, n: number, r: (i: number, a: number) => number, a0 = 0): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const a = a0 + (i * TAU) / n,
      k = r(i, a)
    return [c[0] + Math.cos(a) * rx * k, c[1] + Math.sin(a) * ry * k]
  })

function rng(seed: string): Rnd {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Outline polygon of a pen stroke whose width follows `width(t)` along its length, with round ends. */
function brush(raw: readonly Pt[], width: (t: number) => number): Pt[] {
  const p = raw.filter((q, i) => i === 0 || Math.hypot(q[0] - raw[i - 1][0], q[1] - raw[i - 1][1]) > 1e-6)
  const last = p.length - 1,
    len = [0]
  for (let i = 1; i <= last; i++)
    len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
  const dir = (a: Pt, b: Pt): Pt => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  }
  const left: Pt[] = [],
    right: Pt[] = []
  for (let i = 0; i <= last; i++) {
    const din = dir(p[Math.max(0, i - 1)], p[Math.max(1, i)]),
      dout = dir(p[Math.min(i, last - 1)], p[Math.min(i + 1, last)])
    let mx = -din[1] - dout[1],
      my = din[0] + dout[0]
    const ml = Math.hypot(mx, my) || 1
    mx /= ml
    my /= ml
    const h = width(len[i] / len[last]) / 2 / Math.max(0.55, mx * -din[1] + my * din[0])
    left.push([p[i][0] + mx * h, p[i][1] + my * h])
    right.push([p[i][0] - mx * h, p[i][1] - my * h])
  }
  const cap = (c: Pt, d: Pt, r: number) =>
    [1, 2, 3, 4, 5].map((j): Pt => {
      const a = (j * Math.PI) / 6
      return [
        c[0] + r * (Math.cos(a) * -d[1] + Math.sin(a) * d[0]),
        c[1] + r * (Math.cos(a) * d[0] + Math.sin(a) * d[1]),
      ]
    })
  const d0 = dir(p[0], p[1]),
    d1 = dir(p[last - 1], p[last])
  return [
    ...left,
    ...cap(p[last], d1, width(1) / 2),
    ...right.reverse(),
    ...cap(p[0], [-d0[0], -d0[1]], width(0) / 2),
  ]
}

interface Unit {
  s: readonly Stroke[]
  w: number
  brush: boolean
  ws: number
}
function units(text: string): Unit[] {
  const out: Unit[] = []
  for (const ch of text.normalize('NFD')) {
    const mark = marks[ch],
      prev = out[out.length - 1]
    if (mark && prev) {
      prev.s = [...prev.s, ...mark]
      prev.w = Math.max(prev.w, 122)
      continue
    }
    const base = small[ch],
      g = latin[ch] ?? kana[base ?? ch]
    if (!g) throw new Error(`wordSvg: no glyph for "${ch}"`)
    const k = base ? 0.62 : 1
    out.push({
      s: base
        ? g.s.map((st) => ({ ...st, p: st.p.map(([x, y]): Pt => [4 + x * k, 100 - (100 - y) * k]) }))
        : g.s,
      w: g.w * k + (base ? 4 : 0),
      brush: !latin[ch],
      ws: base ? 0.8 : 1,
    })
  }
  return out
}

export interface Letter {
  brush: boolean
  d: string
  w: number
  box: Box
}
/** Lays the glyphs out with seeded jitter, then projects every point through the word's perspective. */
export function letters(word: Look & { id: string; text: string }): Letter[] {
  const rnd = rng(word.id)
  let pen = 0
  const placed = units(word.text).map((u) => {
    const W = u.brush ? BRUSH : LINE,
      sc = 1 + (rnd() - 0.5) * 0.14,
      rot = (rnd() - 0.5) * 14 * DEG,
      jit = (rnd() - 0.5) * 14
    const span = u.w + W,
      c = Math.cos(rot),
      s = Math.sin(rot),
      at: Pt = [pen + (span * sc) / 2, 50 + jit]
    const place = ([x, y]: Pt): Pt => {
      const dx = (x - u.w / 2) * sc,
        dy = (y - 50) * sc
      return [at[0] + dx * c - dy * s, at[1] + dx * s + dy * c]
    }
    pen += span * sc - (u.brush ? 10 : 4)
    const shapes = u.s.map((st) => {
      if (!u.brush) return { p: st.p.map(place), z: !!st.z }
      const [a, b] = st.t ?? [1, 0.7]
      return {
        p: brush(st.p, (t) => BRUSH * u.ws * (a + (b - a) * t) * (1 + 0.12 * Math.sin(Math.PI * t))).map(
          place,
        ),
        z: true,
      }
    })
    return { brush: u.brush, shapes, w: W * sc, at }
  })

  const lb = empty()
  for (const l of placed) for (const s of l.shapes) for (const p of s.p) grow(lb, p)
  const [cx, cy] = mid(lb),
    hw = (lb.x1 - lb.x0) / 2,
    depth = 1.6 * Math.max(...size(lb))
  const { turn = 0, lean = 0, tilt = 0, bend = 0, skew = 0 } = word
  const ct = Math.cos(turn * DEG),
    st = Math.sin(turn * DEG),
    cl = Math.cos(lean * DEG),
    sl = Math.sin(lean * DEG)
  const cr = Math.cos(tilt * DEG),
    sr = Math.sin(tilt * DEG),
    k = Math.tan(skew * DEG)
  const warp = ([x, y]: Pt): Pt => {
    const u = (x - cx) / hw
    y -= bend * (1 - u * u)
    x -= k * (y - cy)
    const X = x - cx,
      Y = y - cy,
      z = depth / (depth + X * st + Y * sl),
      px = X * ct * z,
      py = Y * cl * z
    return [cx + px * cr - py * sr, cy + px * sr + py * cr]
  }
  const scale = (p: Pt) => {
    const a = warp(p),
      b = warp([p[0] + 1, p[1]]),
      c = warp([p[0], p[1] + 1])
    return Math.sqrt(Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])))
  }
  return placed.map((l) => {
    const box = empty(),
      w = l.brush ? 0 : l.w * scale(l.at),
      pad = w * 0.7 + EDGE + RIM
    const d = l.shapes
      .map((s) => {
        const q = s.p.map(warp)
        for (const p of q) grow(box, p, pad)
        return line(q, s.z)
      })
      .join('')
    return { brush: l.brush, d, w, box }
  })
}

function smooth(p: readonly Pt[]): string {
  const at = (i: number) => p[(i + p.length) % p.length]
  return (
    'M' +
    pt(p[0]) +
    p
      .map((p1, i) => {
        const p0 = at(i - 1),
          p2 = at(i + 1),
          p3 = at(i + 2)
        return (
          'C' +
          pt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]) +
          ' ' +
          pt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]) +
          ' ' +
          pt(p2)
        )
      })
      .join('') +
    'Z'
  )
}
const slab = (d: string, fill: string, dot?: string, drop: Pt = [8, 10], w = 4) =>
  `<path d="${d}" fill="${INK}" transform="translate(${pt(drop)})"/><path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>` +
  (dot ? `<path d="${d}" fill="${dot}"/>` : '')
const star = ([x, y]: Pt, r: number) => {
  const q = r * 0.16
  return `M${pt([x, y - r])}Q${pt([x + q, y - q])} ${pt([x + r, y])}Q${pt([x + q, y + q])} ${pt([x, y + r])}Q${pt([x - q, y + q])} ${pt([x - r, y])}Q${pt([x - q, y - q])} ${pt([x, y - r])}Z`
}
const ZIG: readonly Pt[] = [
  [0.3, 0],
  [0.78, 0],
  [0.52, 0.38],
  [0.84, 0.38],
  [0.18, 1],
  [0.38, 0.54],
  [0.08, 0.54],
]
const bolt = (at: Pt, s: number, deg: number) => {
  const c = Math.cos(deg * DEG),
    n = Math.sin(deg * DEG)
  return line(
    ZIG.map(([u, v]): Pt => [at[0] + (u * c - v * n) * s, at[1] + (u * n + v * c) * s]),
    true,
  )
}

/** Backdrop art. `pad` is the frame margin around the lettering: left, top, right, bottom. */
export const art: Record<
  Backdrop,
  { pad: readonly [number, number, number, number]; power: Power; draw: (c: Ctx) => string }
> = {
  burst: {
    pad: [60, 64, 60, 64],
    power: 'dragon-ball',
    draw: ({ f, rnd, bg, dot }) => {
      const c = mid(f),
        [w, h] = size(f),
        n = 13 + Math.floor(rnd() * 6),
        a0 = rnd()
      const spikes = (k: number) =>
        line(
          ring(
            c,
            w / 2 - 12,
            h / 2 - 12,
            n * 2,
            (i) => k * (i % 2 ? 0.6 + rnd() * 0.12 : 0.84 + rnd() * 0.16),
            a0,
          ),
          true,
        )
      return slab(spikes(1), bg, dot) + `<path d="${spikes(0.62)}" fill="${PAPER}" fill-opacity=".5"/>`
    },
  },
  cloud: {
    pad: [56, 60, 56, 60],
    power: 'solar-strength',
    draw: ({ f, rnd, bg, dot }) => {
      const c = mid(f),
        [w, h] = size(f),
        rx = w / 2 - 16,
        ry = h / 2 - 16,
        r0 = Math.min(rx, ry),
        n = 12 + Math.floor(rnd() * 4)
      const puffs = Array.from({ length: n }, (_, i): [Pt, number] => {
        const a = ((i + rnd() * 0.4) / n) * TAU,
          r = r0 * (0.3 + rnd() * 0.14)
        return [[c[0] + Math.cos(a) * (rx - r), c[1] + Math.sin(a) * (ry - r)], r]
      })
      const body = (g: number) =>
        oval(c, rx * 0.8 + g, ry * 0.74 + g) + puffs.map(([p, r]) => oval(p, r + g)).join('')
      const glow = puffs
        .filter((_, i) => i % 3 === 0)
        .map(([p, r]) => oval([c[0] + (p[0] - c[0]) * 0.55, c[1] + (p[1] - c[1]) * 0.55], r * 0.7))
        .join('')
      const rocks = [-0.8, 0.7, 2.4, 3.9]
        .map((a) => {
          const p: Pt = [c[0] + Math.cos(a) * (rx + 4), c[1] + Math.sin(a) * (ry + 4)],
            s = 7 + rnd() * 8
          return line(
            ring(p, s, s, 5, () => 0.6 + rnd() * 0.5, rnd() * 6),
            true,
          )
        })
        .join('')
      return (
        `<path d="${body(4)}" fill="${INK}" transform="translate(8 10)"/><path d="${body(4)}" fill="${INK}"/>` +
        `<path d="${body(0)}" fill="${bg}"/><path d="${body(0)}" fill="${dot}"/><path d="${glow}" fill="${PAPER}" fill-opacity=".4"/>` +
        slab(rocks, bg, undefined, [3, 4], 3)
      )
    },
  },
  speed: {
    pad: [120, 36, 40, 40],
    power: 'speed-force',
    draw: ({ f, b, rnd, bg, dot }) => {
      const cy = (b.y0 + b.y1) / 2,
        h = (b.y1 - b.y0) * 0.42,
        head = b.x1 - (b.x1 - b.x0) * 0.14,
        tail = f.x0 + 8
      const top: Pt[] = [],
        bot: Pt[] = []
      for (let i = 0; i <= 16; i++) {
        const t = i / 16,
          x = tail + (head - tail) * t,
          y = h * Math.sqrt(t)
        top.push([x, cy - y])
        bot.push([x, cy + y])
      }
      let lines = ''
      for (let i = 0; i < 16; i++) {
        const y = f.y0 + 16 + rnd() * (f.y1 - f.y0 - 32),
          x1 = b.x0 + rnd() * (b.x1 - b.x0) * 0.45,
          x0 = f.x0 + rnd() * (x1 - f.x0) * 0.4,
          t = 1.5 + rnd() * 4
        lines += line(
          [
            [x0, y],
            [x1, y - t],
            [x1 + t * 2, y],
            [x1, y + t],
          ],
          true,
        )
      }
      return (
        slab(line([...top, ...arc(head, cy, h * 0.8, h, -90, 90, 1), ...bot.reverse()], true), bg, dot) +
        `<path d="${lines}" fill="${INK}"/>`
      )
    },
  },
  slash: {
    pad: [64, 64, 64, 64],
    power: 'demon-slayer',
    draw: ({ f, b, rnd, bg, dot }) => {
      const [w, h] = size(f),
        th = (b.y1 - b.y0) * 0.5,
        lift = rnd() * 0.1
      const path = (o: number) =>
        curve(
          [f.x0 + 16 + o, f.y1 - 22 - o],
          [f.x0 + w * (0.3 + lift) - o, f.y0 + h * 0.04 - o],
          [f.x1 - 16 - o, f.y0 + 26 + o],
          32,
        )
      const blade = brush(path(0), (t) => th * Math.sin(Math.PI * t) ** 0.7)
      const shine = brush(path(th * 0.18), (t) => th * 0.22 * Math.sin(Math.PI * t))
      const trails = [1, 2, 3]
        .map((j) =>
          line(
            brush(path(-th * 0.4 - j * 12), (t) => (5 - j) * 1.4 * Math.sin(Math.PI * t)),
            true,
          ),
        )
        .join('')
      return (
        slab(line(blade, true), bg, dot) +
        `<path d="${line(shine, true)}" fill="${PAPER}"/><path d="${trails}" fill="${INK}"/>`
      )
    },
  },
  bolt: {
    pad: [70, 64, 70, 64],
    power: 'thunder-god',
    draw: ({ f, rnd, bg, dot }) => {
      const c = mid(f),
        [w, h] = size(f)
      const aura = line(
        ring(
          c,
          w / 2 - 14,
          h / 2 - 14,
          30,
          (i) => (i % 2 ? 0.66 + rnd() * 0.14 : 0.82 + rnd() * 0.18),
          rnd(),
        ),
        true,
      )
      const s = Math.min(h * 0.55, 150)
      return (
        slab(aura, bg, dot) +
        slab(
          bolt([f.x0 + 14, f.y0 + 6], s, -14) + bolt([f.x1 - s * 0.7, f.y1 - s * 0.98], s * 0.9, 12),
          PAPER,
          undefined,
          [5, 6],
          3.5,
        )
      )
    },
  },
  crack: {
    pad: [64, 64, 64, 64],
    power: 'gamma-rage',
    draw: ({ f, rnd, bg, dot }) => {
      const c = mid(f),
        [w, h] = size(f),
        rx = w / 2 - 12,
        ry = h / 2 - 12
      const shard = line(
        ring(c, rx, ry, 22, (i) => (i % 2 ? 0.5 + rnd() * 0.18 : 0.78 + rnd() * 0.22), rnd()),
        true,
      )
      const cracks = Array.from({ length: 7 }, (_, j) => {
        const a = ((j + rnd() * 0.6) / 7) * TAU
        const p = [0, 1, 2, 3, 4].map((s): Pt => {
          const r = 0.22 + s * 0.2,
            e = a + (s ? (rnd() - 0.5) * 0.3 : 0)
          return [c[0] + Math.cos(e) * rx * r, c[1] + Math.sin(e) * ry * r]
        })
        return line(
          brush(p, (t) => 9 * (1 - t) + 1.5),
          true,
        )
      }).join('')
      const chips = [0.6, 2.2, 3.6, 5.3]
        .map((a) => {
          const p: Pt = [c[0] + Math.cos(a) * rx * 0.98, c[1] + Math.sin(a) * ry * 0.98],
            s = 8 + rnd() * 9
          return line(
            ring(p, s, s, 3, () => 0.7 + rnd() * 0.5, rnd() * 6),
            true,
          )
        })
        .join('')
      return (
        slab(shard, bg, dot) +
        `<path d="${cracks}" fill="${INK}"/>` +
        slab(chips, PAPER, undefined, [3, 4], 3)
      )
    },
  },
  focus: {
    pad: [84, 72, 84, 72],
    power: 'my-hero-academia',
    draw: ({ f, b, rnd, bg, dot }) => {
      const c = mid(f),
        [bw, bh] = size(b),
        rx = bw / 2 + 4,
        ry = bh / 2 + 10
      let rays = ''
      for (let i = 0; i < 96; i++) {
        const a = ((i + rnd() * 0.8) / 96) * TAU,
          dx = Math.cos(a),
          dy = Math.sin(a),
          reach = 1.1 + rnd() * 0.35
        const t = Math.min(
          dx > 0 ? (f.x1 - c[0]) / dx : (f.x0 - c[0]) / dx,
          dy > 0 ? (f.y1 - c[1]) / dy : (f.y0 - c[1]) / dy,
        )
        const tip: Pt = [c[0] + dx * rx * reach, c[1] + dy * ry * reach],
          end: Pt = [c[0] + dx * t, c[1] + dy * t],
          hw = 1 + rnd() * 5
        if (Math.hypot(tip[0] - c[0], tip[1] - c[1]) < t)
          rays += line(
            [tip, [end[0] - dy * hw, end[1] + dx * hw], [end[0] + dy * hw, end[1] - dx * hw]],
            true,
          )
      }
      return (
        slab(
          line(
            ring(c, rx, ry, 40, () => 0.97 + rnd() * 0.06),
            true,
          ),
          bg,
          dot,
        ) + `<path d="${rays}" fill="${INK}"/>`
      )
    },
  },
  rumble: {
    pad: [76, 70, 76, 70],
    power: 'jujutsu-kaisen',
    draw: ({ f, b, rnd, bg, dot }) => {
      const c = mid(f),
        [bw, bh] = size(b),
        rx = bw / 2 + 4,
        ry = bh / 2 + 6
      const wave = (g: number, amp: number, k: number) => {
        const ph = rnd() * TAU
        return line(
          ring(c, rx + g, ry + g, 96, (_, a) => 1 + amp * Math.sin(k * a + ph)),
          true,
        )
      }
      const rings = [14, 30, 46]
        .map(
          (g, j) =>
            `<path d="${wave(g, 0.025, 14 + j * 4)}" fill="none" stroke="${INK}" stroke-width="${4 - j}" stroke-linejoin="round"${j === 2 ? ' stroke-dasharray="26 12"' : ''}/>`,
        )
        .join('')
      return slab(wave(0, 0.04, 10), bg, dot) + rings
    },
  },
  sparkle: {
    pad: [70, 64, 70, 64],
    power: 'classic-anime',
    draw: ({ f, b, rnd, bg, dot }) => {
      const c = mid(f),
        [bw, bh] = size(b),
        [fw, fh] = size(f)
      const stars = Array.from({ length: 9 }, (_, i) => {
        const a = ((i + rnd() * 0.5) / 9) * TAU,
          r = 0.82 + rnd() * 0.18
        return star(
          [c[0] + Math.cos(a) * (fw / 2 - 26) * r, c[1] + Math.sin(a) * (fh / 2 - 24) * r],
          i % 3 ? 9 + rnd() * 8 : 20 + rnd() * 10,
        )
      }).join('')
      return slab(oval(c, bw / 2 + 2, bh / 2 + 12), bg, dot) + slab(stars, PAPER, undefined, [3, 4], 3)
    },
  },
  ring: {
    pad: [72, 68, 72, 68],
    power: 'vibranium',
    draw: ({ f, b, rnd, bg, dot }) => {
      const c = mid(f),
        [bw, bh] = size(b),
        rx = bw / 2 + 2,
        ry = bh / 2 + 8
      const rings = [16, 32, 48]
        .map(
          (g, j) =>
            `<path d="${oval(c, rx + g, ry + g)}" fill="none" stroke="${INK}" stroke-width="${5 - j * 1.2}" stroke-linecap="round" stroke-dasharray="${num(50 + rnd() * 80)} ${num(10 + rnd() * 12)}" stroke-dashoffset="${num(rnd() * 100)}"/>`,
        )
        .join('')
      return slab(oval(c, rx, ry), bg, dot) + rings
    },
  },
  splat: {
    pad: [72, 68, 72, 68],
    power: 'ocean-king',
    draw: ({ f, rnd, bg, dot }) => {
      const c = mid(f),
        [w, h] = size(f),
        rx = w / 2 - 30,
        ry = h / 2 - 30,
        ph = rnd() * TAU
      const blob = smooth(
        ring(
          c,
          rx,
          ry,
          18,
          (i, a) => 0.84 + 0.06 * Math.sin(3 * a + ph) + (i % 3 ? rnd() * 0.05 : 0.1 + rnd() * 0.14),
        ),
      )
      const drops = Array.from({ length: 7 }, (_, i) => {
        const a = ((i + rnd() * 0.6) / 7) * TAU,
          g = 10 + rnd() * 12
        return oval([c[0] + Math.cos(a) * (rx + g), c[1] + Math.sin(a) * (ry + g)], 4 + rnd() * 7)
      }).join('')
      return slab(blob + drops, bg, dot)
    },
  },
}

export interface SvgOptions {
  /** Letter fill. Defaults to the word's own color. */
  color?: string
  /** Rendered width in px. Omit to size the SVG with CSS. */
  size?: number
  /** Prefix for internal ids. Must be unique per document when several SVGs share a page. */
  id?: string
}

/** The package stylesheet animates standalone SVG markup via `data-motion`. */
export function wordSvg(word: Word, { color = word.color, size: px, id = word.id }: SvgOptions = {}): string {
  const uid = esc(id),
    fill = esc(color),
    ls = letters(word),
    b = empty()
  for (const l of ls) {
    grow(b, [l.box.x0, l.box.y0])
    grow(b, [l.box.x1 + DROP[0], l.box.y1 + DROP[1]])
  }
  const {
    pad: [pl, pt0, pr, pb],
    draw,
  } = art[word.back]
  const f = { x0: b.x0 - pl, y0: b.y0 - pt0, x1: b.x1 + pr, y1: b.y1 + pb },
    wide = (f.y1 - f.y0) * 1.15 - (f.x1 - f.x0)
  if (wide > 0) {
    f.x0 -= wide / 2
    f.x1 += wide / 2
  }
  const back = draw({ f, b, rnd: rng(word.id + '/bg'), bg: esc(word.bg), dot: `url(#${uid}-dot)` })
  const [vw, vh] = size(f),
    out = 2 * (EDGE + RIM)
  const paint = (l: Letter, c: string, extra = 0) =>
    l.brush
      ? `fill="${c}"` + (extra ? ` stroke="${c}" stroke-width="${extra}"` : '')
      : `stroke="${c}" stroke-width="${num(l.w + extra)}"`
  const glyphs = ls
    .map((l, i) => {
      const use = (attrs: string) => `<use href="#${uid}-${i}" ${attrs}/>`
      return (
        `<g class="mv-lettering-l" style="--i:${i}">${use(`x="${DROP[0]}" y="${DROP[1]}" ${paint(l, INK, out)}`)}${use(paint(l, PAPER, out))}` +
        `${use(paint(l, INK, 2 * EDGE))}${use(paint(l, fill))}${use(paint(l, `url(#${uid}-shade)`))}</g>`
      )
    })
    .join('')
  const defs =
    ls
      .map(
        (l, i) =>
          `<path id="${uid}-${i}" d="${l.d}" ${l.brush ? 'stroke-linejoin="round"' : 'fill="none" stroke-linecap="square" stroke-miterlimit="2.6"'}/>`,
      )
      .join('') +
    `<linearGradient id="${uid}-shade" x2="0" y2="1"><stop offset=".04" stop-color="#fff" stop-opacity=".6"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/>` +
    `<stop offset=".64" stop-opacity="0"/><stop offset=".64" stop-opacity=".16"/></linearGradient>` +
    `<pattern id="${uid}-dot" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="4.5" cy="4.5" r="2" fill="${INK}" fill-opacity=".2"/></pattern>`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${num(f.x0)} ${num(f.y0)} ${num(vw)} ${num(vh)}"` +
    (px ? ` width="${num(px)}" height="${num((px * vh) / vw)}"` : '') +
    ` role="img" aria-label="${esc(word.text)}" class="mv-lettering-svg" data-motion="${word.motion}"><title>${esc(word.text)}</title>` +
    `<defs>${defs}</defs><g class="mv-lettering-bg">${back}</g><g class="mv-lettering-word">${glyphs}</g></svg>`
  )
}

/** Generate a React example with the selected lettering and effects. */
export function wordCode(
  word: Word,
  { color, size: px, speed }: { color?: string; size?: number; speed?: number } = {},
  effects?: EffectOptions,
): string {
  const props = [`word="${word.id}"`]
  if (color && color !== word.color) props.push(`color="${esc(color)}"`)
  if (px) props.push(`size={${px}}`)
  if (effects) props.push('effects={' + JSON.stringify(effects) + '}')
  if (speed && speed !== 1) props.push(`speed={${speed}}`)
  return `'use client'\nimport { ComicWord } from '@multiverse-ui/react'\nimport '@multiverse-ui/react/styles.css'\n\nexport default function Example() {\n  return <ComicWord ${props.join(' ')} />\n}`
}
