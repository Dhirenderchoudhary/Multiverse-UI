import { ink, lerp, noise, poly, tau, type XY } from './brush'
type C = CanvasRenderingContext2D

const at = (c: C, x: number, y: number, a: number, draw: () => void) => {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  draw()
  c.restore()
}
const oval = (x: number, y: number, rx: number, ry = rx) => {
  const p = new Path2D()
  p.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, tau)
  return p
}

/** Round shield with a star, spinning like a plate. */
export function shield(c: C, x: number, y: number, q: number, turn: number, s: string[], line: string) {
  if (q < 2) return
  at(c, x, y, -0.3, () => {
    c.scale(1, 0.84)
    ink(c, oval(0, 0, q), s[0], line, 2.4)
    for (const [k, tone] of [
      [0.79, '#fff'],
      [0.6, s[0]],
      [0.42, s[1]],
    ] as const) {
      c.fillStyle = tone
      c.fill(oval(0, 0, q * k))
    }
    c.fillStyle = '#fff'
    c.fill(
      poly(
        Array.from({ length: 10 }, (_, i): XY => {
          const e = (i / 10) * tau + turn,
            k = q * (i % 2 ? 0.15 : 0.38)
          return [Math.cos(e) * k, Math.sin(e) * k]
        }),
      ),
    )
    // Two bands of light that turn with it.
    c.fillStyle = '#ffffff66'
    for (const e of [turn, turn + Math.PI]) {
      const shine = new Path2D()
      shine.moveTo(0, 0)
      shine.arc(0, 0, q, e, e + 0.42)
      shine.closePath()
      c.fill(shine)
    }
  })
}
/** Iron links laid along a path. */
export function chain(c: C, points: readonly XY[], q: number, fill: string, line: string) {
  if (q < 1.5) return
  let left = 0,
    k = 0
  c.lineCap = 'round'
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      dx = points[i][0] - ax,
      dy = points[i][1] - ay,
      l = Math.hypot(dx, dy)
    for (; left <= l && l > 0; left += q * 1.6, k++)
      at(c, ax + (dx * left) / l, ay + (dy * left) / l, Math.atan2(dy, dx), () => {
        const link = k % 2 ? new Path2D(`M${-q * 0.8} 0H${q * 0.8}`) : oval(0, 0, q, q * 0.58)
        c.strokeStyle = line
        c.lineWidth = q * 0.86
        c.stroke(link)
        c.strokeStyle = fill
        c.lineWidth = q * 0.4
        c.stroke(link)
      })
    left -= l
  }
}
/** An arrow whose tip rests on the given point. */
export function arrow(
  c: C,
  x: number,
  y: number,
  a: number,
  long: number,
  tone: string,
  line: string,
  k = 1,
) {
  if (k < 0.1) return
  at(c, x, y, a, () => {
    c.scale(k, k)
    ink(c, new Path2D(`M${-long}-2H-8V2H${-long}Z`), '#e6d5b0', line, 1.4)
    for (const d of [-1, 1])
      ink(
        c,
        new Path2D(`M${-long + 26} ${d * 1.5}L${-long + 12} ${d * 10}H${-long - 9}L${-long} ${d * 1.5}Z`),
        tone,
        line,
        1.4,
      )
    ink(c, new Path2D('M2 0L-17-7.5L-12 0L-17 7.5Z'), '#f3f8ff', line, 1.5)
  })
}
/** A clenched glove that points along `a`. `q` is half its height. */
export function fist(
  c: C,
  x: number,
  y: number,
  q: number,
  a: number,
  glove: string,
  line: string,
  cuff = '#fff',
) {
  if (q < 3) return
  at(c, x, y, a, () => {
    // Never upside down, whatever way it flies.
    if (Math.cos(a) < 0) c.scale(1, -1)
    const w = Math.max(1.4, q * 0.07)
    const block = (bx: number, by: number, bw: number, bh: number, br: number) => {
      const p = new Path2D()
      p.roundRect(bx * q, by * q, bw * q, bh * q, br * q)
      return p
    }
    ink(c, block(-2, -0.66, 1.1, 1.32, 0.16), cuff, line, w)
    ink(c, block(-1.1, -0.9, 1.65, 1.8, 0.5), glove, line, w)
    for (let i = 0; i < 4; i++) ink(c, block(0.1, -0.94 + i * 0.46, 0.92, 0.5, 0.23), glove, line, w)
    ink(c, block(-0.42, 0.2, 1.02, 0.5, 0.25), glove, line, w)
    c.fillStyle = '#ffffff8c'
    for (let i = 0; i < 3; i++) c.fill(block(0.42, -0.82 + i * 0.46, 0.36, 0.11, 0.05))
  })
}
export function flower(c: C, x: number, y: number, q: number, turn: number, tones: string[], line: string) {
  if (q < 1.5) return
  at(c, x, y, turn, () => {
    for (let i = 0; i < 6; i++)
      at(c, 0, 0, (i / 6) * tau, () => {
        const petal = new Path2D(
          `M0 0C${q * 0.35} ${-q * 0.62} ${q * 1.05} ${-q * 0.5} ${q} 0C${q * 1.05} ${q * 0.5} ${q * 0.35} ${q * 0.62} 0 0Z`,
        )
        ink(c, petal, tones[i % 2], line, 1.6)
      })
    ink(c, oval(0, 0, q * 0.3), tones[2], line, 1.4)
  })
}
export function leaf(c: C, x: number, y: number, q: number, a: number, fill: string, line: string) {
  if (q < 1.5) return
  at(c, x, y, a, () => {
    ink(
      c,
      new Path2D(`M0 0Q${q * 0.7} ${-q * 0.75} ${q * 1.9} 0Q${q * 0.7} ${q * 0.75} 0 0Z`),
      fill,
      line,
      1.5,
    )
    c.strokeStyle = line
    c.lineWidth = 1
    c.stroke(new Path2D(`M${q * 0.2} 0H${q * 1.4}`))
  })
}
export function heart(x: number, y: number, q: number) {
  return new Path2D(
    `M${x} ${y + q}C${x - q * 1.9} ${y - q * 0.2} ${x - q * 0.9} ${y - q * 1.5} ${x} ${y - q * 0.5}C${x + q * 0.9} ${y - q * 1.5} ${x + q * 1.9} ${y - q * 0.2} ${x} ${y + q}Z`,
  )
}
/** Crescent moon that opens to the right. */
export function moon(q: number) {
  const p = new Path2D()
  p.arc(0, 0, q, 0.9, tau - 0.9)
  p.arc(q * 0.5, 0, q * 0.79, -1.418, 1.418, true)
  p.closePath()
  return p
}
/** Six-armed snowflake, as one stroke. */
export function flake(c: C, x: number, y: number, q: number, turn: number, color: string) {
  if (q < 2) return
  const p = new Path2D()
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * tau + turn,
      to = (d: number, e = 0): XY => [x + Math.cos(a + e) * q * d, y + Math.sin(a + e) * q * d]
    p.moveTo(x, y)
    p.lineTo(...to(1))
    for (const e of [-0.36, 0.36]) {
      p.moveTo(...to(0.52))
      p.lineTo(...to(0.86, e))
    }
  }
  c.strokeStyle = color
  c.lineWidth = Math.max(1, q * 0.13)
  c.lineCap = 'round'
  c.stroke(p)
}
/** A shard of ice with a lit side and a shaded one. */
export function crystal(c: C, x: number, y: number, a: number, long: number, wide: number, line: string) {
  if (long < 3 || wide < 0.6) return
  at(c, x, y, a, () => {
    const edge: XY[] = [
      [0, -wide],
      [long * 0.74, -wide * 0.86],
      [long, 0],
      [long * 0.66, wide],
      [0, wide],
    ]
    ink(c, poly(edge), '#8fd8ff', line, 1.3)
    c.fillStyle = '#effcff'
    c.fill(
      poly([
        [0, -wide],
        [long * 0.74, -wide * 0.86],
        [long, 0],
        [0, -wide * 0.1],
      ]),
    )
    c.fillStyle = '#3f9fe0'
    c.fill(
      poly([
        [0, wide * 0.5],
        [long * 0.72, wide * 0.42],
        [long * 0.66, wide],
        [0, wide],
      ]),
    )
  })
}
export function crow(x: number, y: number, q: number, flap: number) {
  const lift = Math.sin(flap) * q * 0.7,
    p = new Path2D(`M${x} ${y - q * 0.2}`)
  for (const d of [1, -1]) {
    p.moveTo(x, y - q * 0.2)
    p.quadraticCurveTo(x + d * q * 0.7, y - q * 0.5 - lift, x + d * q * 1.7, y - lift * 1.3)
    p.lineTo(x + d * q * 1.25, y + q * 0.06 - lift * 0.8)
    p.lineTo(x + d * q * 1.05, y + q * 0.34 - lift * 0.6)
    p.lineTo(x + d * q * 0.72, y + q * 0.16 - lift * 0.3)
    p.lineTo(x, y + q * 0.42)
    p.closePath()
  }
  return p
}
/** A row of fire. Every `beat` it is drawn again from scratch. */
export function flames(
  c: C,
  x0: number,
  x1: number,
  y: number,
  tall: number,
  beat: number,
  tones: readonly string[],
  line: string,
) {
  if (tall < 4) return
  const n = Math.max(3, Math.round((x1 - x0) / 26)),
    low = Math.min(9, tall * 0.1)
  tones.forEach((tone, layer) => {
    const k = 1 - layer * 0.27,
      p = new Path2D()
    p.moveTo(x0, y)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        up = tall * k * (0.5 + noise(i + beat * 5, layer + 2) * 0.72),
        sway = (noise(i + beat, layer + 7) - 0.5) * 18
      p.quadraticCurveTo(lerp(x0, x1, i / n), y - up * 0.42, lerp(x0, x1, u) + sway, y - up)
      p.quadraticCurveTo(lerp(x0, x1, (i + 1) / n), y - up * 0.42, lerp(x0, x1, (i + 1) / n), y - up * 0.16)
    }
    // Only the tongues are outlined. A line along the foot would make the fire look like it sits in a tray.
    const body = new Path2D(p)
    for (let i = n; i > 0; i--)
      body.quadraticCurveTo(lerp(x0, x1, (i - 0.5) / n), y + low * 2 * k, lerp(x0, x1, (i - 1) / n), y)
    c.fillStyle = tone
    c.fill(body)
    if (layer) return
    c.strokeStyle = line
    c.lineWidth = 2.2
    c.lineJoin = 'round'
    c.stroke(p)
  })
}
