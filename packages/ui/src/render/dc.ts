import {
  INK,
  blade,
  bolt,
  crescent,
  ease,
  glow,
  gone,
  ink,
  lerp,
  noise,
  poly,
  pop,
  puff,
  sector,
  star,
  strike,
  tau,
  twinkle,
  type Brush,
  type Paint,
  type XY,
} from './brush'
import { arrow, crow, crystal, flake, flower, leaf } from './props'
import type { PowerOf } from '../powers'
const K = INK.dc

/** 0 before `from`, 1 after `from + long`. */
const span = (t: number, from: number, long: number) => Math.min(1, Math.max(0, (t - from) / long))

/** Broken plates of shadow. They burst out, hang for a moment, then gravity takes them. */
function shards({ c, s, t, r, w, h, seed }: Brush, n: number, fill: string) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * tau + noise(i, seed) * 0.5,
      far = 0.35 + noise(i, seed + 1) * 0.6,
      late = noise(i, seed + 4) * 0.14,
      drop = span(t, 0.3 + late, 0.62)
    const size = (12 + noise(i, seed + 2) * 17) * (1 - drop ** 2) * ease(t * 7)
    if (size < 1) continue
    const d = ease(t * 3.4) * (0.85 + t * 0.4)
    c.save()
    c.translate(
      Math.cos(a) * (w * 0.8 + r * far * d),
      Math.sin(a) * (h * 0.8 + r * far * d) + drop * drop * r * 1.9,
    )
    c.rotate(a + (noise(i, seed + 3) - 0.5) * 7 * t)
    ink(
      c,
      poly([
        [-size * 0.7, -size * 0.35],
        [size * 1.5, -size * 0.1],
        [size * 0.5, size * 0.5],
        [-size * 0.5, size * 0.4],
      ]),
      fill,
      K,
      1,
    )
    c.strokeStyle = s.secondary
    c.lineWidth = 1.6
    c.stroke(new Path2D(`M${-size * 0.7} ${-size * 0.35}L${size * 1.5} ${-size * 0.1}`))
    c.restore()
  }
}
function bat(x: number, y: number, q: number, flap: number) {
  const p = new Path2D(),
    lift = Math.sin(flap) * q * 0.45
  p.moveTo(x, y + q * 0.35)
  for (const d of [1, -1]) {
    const pts: XY[] = [
      [0.28, 0.12],
      [0.62, 0.26],
      [1.1, 0.1],
      [1.5, -0.34],
      [0.8, -0.36],
      [0.24, -0.16],
      [0.13, -0.42],
      [0, -0.26],
    ]
    const ordered = d > 0 ? pts : pts.slice(0, -1).reverse()
    for (const [u, v] of ordered) p.lineTo(x + d * u * q, y + v * q - lift * u * 0.8)
  }
  p.closePath()
  return p
}

export const dc: Record<PowerOf<'dc'>, Paint> = {
  'dark-vigilante': (b) => {
    const { c, t, r, s, w, h, seed } = b
    if (b.back) {
      // A searchlight swings in, finds the control, loses it again and shuts like an eye.
      const find = ease(t * 6),
        lose = span(t, 0.34, 0.6),
        shut = 1 - span(t, 0.46, 0.5) ** 1.5
      const px = lerp(-r * 1.5, 0, find) + Math.sin(lose * 5.2) * r * 0.75,
        py = -Math.sin(lose * 3.1) * r * 0.22
      const x = (w + r * 0.6) * (0.35 + 0.65 * find),
        y = (h + r * 0.56) * (0.35 + 0.65 * find) * shut
      c.save()
      c.globalAlpha *= Math.min(1, shut * 2)
      const beam = c.createLinearGradient(0, h + r * 1.5, 0, py)
      beam.addColorStop(0, s.secondary + '00')
      beam.addColorStop(1, s.secondary + 'c8')
      c.fillStyle = beam
      c.fill(
        poly([
          [-12, h + r * 1.6],
          [12, h + r * 1.6],
          [px + x * 0.98, py],
          [px - x * 0.98, py],
        ]),
      )
      c.translate(px, py)
      glow(c, x * 1.35, Math.max(8, y * 1.35), s.secondary, 0.6 * s.glow)
      c.fillStyle = s.secondary
      c.beginPath()
      c.ellipse(0, 0, x, y, 0, 0, tau)
      c.fill()
      c.fillStyle = '#fffbd0'
      c.beginPath()
      c.ellipse(-x * 0.06, -y * 0.08, x * 0.8, y * 0.76, 0, 0, tau)
      c.fill()
      c.restore()
    }
    // The colony breaks out from behind it and leaves over the rooftops.
    const n = b.back ? 13 : 7
    for (let i = 0; i < n; i++) {
      const u = span(t, noise(i, seed + 5) * 0.22, 0.78)
      if (u <= 0 || u >= 1) continue
      const a = noise(i, seed) * tau + u * (i % 2 ? 1.5 : -1.5),
        far = r * (0.5 + noise(i, seed + 1) * 0.8) * u ** 0.6 * 1.7
      const x = Math.cos(a) * (w * 0.5 + far),
        y = Math.sin(a) * (h * 0.4 + far * 0.55) - r * 1.15 * u * u
      const q = (b.back ? 15 : 25) * (0.6 + noise(i, seed + 2) * 0.8) * Math.sin(Math.PI * u ** 0.6)
      if (q > 1.5 && (b.back || Math.abs(y) > h * 0.9 || Math.abs(x) > w * 1.1)) {
        c.save()
        c.translate(x, y)
        c.rotate(Math.sin(a) * 0.5)
        ink(c, bat(0, 0, q, t * 46 + i * 2), '#080a14', '#4a5278', 0.9)
        c.restore()
      }
    }
  },
  'solar-strength': (b) => {
    const { c, r, s, t, w, h, seed } = b
    if (b.back) {
      const x = w + r * 0.95,
        y = h + r * 0.85,
        hot = 1 - t
      glow(c, x * (0.7 + t * 0.5), y * (0.7 + t * 0.5), '#ffcf4a', 0.85 * s.glow * hot)
      // Sunlight turns slowly and is let go from the middle outwards.
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * tau + t * 0.7,
          near = span(t, 0.1 + noise(i, seed) * 0.12, 0.75),
          far = ease(t * 5) * (i % 2 ? 0.72 : 1) * (1 + t * 0.35)
        const thick = 0.075 * (1 - near)
        if (thick < 0.004) continue
        const at = (e: number, d: number): XY => [Math.cos(e) * x * d, Math.sin(e) * y * d]
        c.fillStyle = i % 2 ? '#ffd24a' : s.secondary
        c.fill(poly([at(a - thick, near * far), at(a, far), at(a + thick, near * far)]))
      }
      // The ground takes the landing.
      for (let i = 0; i < 2; i++) {
        const u = span(t, i * 0.13, 0.62)
        if (u <= 0 || u >= 1) continue
        const rx = (w + r * 1.5 * ease(u)) * (1 - i * 0.12)
        c.save()
        c.translate(0, h + 10)
        ink(c, crescent(rx, rx * 0.24, 0, tau * 0.999, 11 * (1 - u), 0.1), i ? s.primary : '#fff3c4', K, 1)
        c.restore()
      }
      for (let i = 0; i < 9; i++) {
        const u = span(t, 0.02, 0.5 + noise(i, seed + 2) * 0.4)
        if (u >= 1) continue
        const dir = (i / 8 - 0.5) * 2,
          q = (5 + noise(i, seed + 1) * 9) * (1 - u),
          px = dir * (w + r * 1.1 * ease(u)),
          py = h + 8 - Math.sin(u * Math.PI) * r * (0.35 + noise(i, seed + 3) * 0.6)
        ink(
          c,
          poly([
            [px - q, py],
            [px, py - q],
            [px + q * 0.9, py + q * 0.2],
            [px, py + q * 0.7],
          ]),
          '#38456e',
          K,
          1.2,
        )
      }
      // The cape cracks past, left to right.
      const from = lerp(-1.5, 1.7, span(t, 0.12, 0.88)),
        to = lerp(-1.2, 1.9, ease(t * 2.1))
      if (to - from > 0.05) {
        const cape = Array.from({ length: 18 }, (_, i): XY => {
          const u = lerp(from, to, i / 17)
          return [
            u * (w + r * 0.45),
            h * 0.55 - Math.cos(u * 1.1) * (h + r * 0.34) + Math.sin(u * 5 - t * 22) * 11,
          ]
        })
        const body = (k: number) => (u: number) => k * Math.sin(Math.PI * u) ** 0.55 * (1 - t * 0.5)
        ink(c, blade(cape, body(36)), '#c0141c', K, 2)
        c.fillStyle = '#ff5a4a'
        c.fill(
          blade(
            cape.map(([px, py]): XY => [px, py - 8]),
            body(8),
          ),
        )
      }
    } else {
      // Heat vision rakes upward, then burns out.
      const reach = ease(t * 7) * r * 1.5,
        fat = 12 * (1 - span(t, 0.16, 0.34))
      if (fat < 0.6) return
      c.save()
      c.translate(w + 2, 0)
      c.rotate(lerp(0.42, -0.6, ease(t * 1.9)))
      for (const d of [-7, 7]) {
        const beam: XY[] = [
          [0, d],
          [reach, d * 1.7 + Math.sin(t * 60) * 2],
        ]
        ink(
          c,
          blade(beam, (u) => fat * (0.6 + u * 0.4)),
          s.secondary,
          '#5c0400',
          1.4,
        )
        c.fillStyle = '#fff3c4'
        c.fill(blade(beam, () => fat * 0.36))
      }
      const q = 9 + fat * 1.4
      ink(c, star(9, q, q, 0.5, seed + Math.floor(t * 30)), '#fff3c4', s.secondary, 2)
      c.restore()
    }
  },
  'speed-force': (b) => {
    const { c, r, t, w, h, s, seed } = b
    const out = gone(t, 0.35),
      beat = seed + Math.floor(t * 14)
    if (b.back) {
      glow(c, w + r * 0.8, h + r * 0.4, s.primary, 0.7 * s.glow * (1 - t))
      // Every streak is a runner: it enters on the left and leaves on the right.
      for (let i = 0; i < 26; i++) {
        const u = span(t, noise(i, seed + 3) * 0.42, 0.5)
        if (u <= 0 || u >= 1) continue
        const y = (noise(i, seed) - 0.5) * (h * 2 + r * 1.05),
          head = lerp(-w - r * 1.3, w + r * 1.5, u ** 0.8),
          len = (r * 0.7 + noise(i, seed + 1) * r) * Math.sin(Math.PI * u)
        c.fillStyle = [s.primary, s.secondary, '#fff'][i % 3]
        c.fill(
          blade(
            [
              [head - len, y],
              [head, y * 0.92],
            ],
            (q) => (3 + noise(i, seed + 2) * 8) * q,
          ),
        )
      }
      for (let i = 0; i < 5; i++)
        strike(
          c,
          [w * 0.7 + r * out, (i - 2) * 9],
          [-(w + r * (1.2 + noise(i, seed)) * (1 - out * 0.8)), (i - 2) * r * 0.32],
          17 * (1 - out),
          beat + i,
          ['#7a0503', s.secondary, '#fff'],
          9,
        )
    } else
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + t * 26,
          far = 10 + out * 46
        const b0: XY = [Math.cos(a) * (w + far), Math.sin(a) * (h + far)],
          b1: XY = [Math.cos(a + 1.1) * (w + far + 6), Math.sin(a + 1.1) * (h + far + 6)]
        strike(c, b0, b1, 8 * (1 - out), beat + i, ['#7a0503', s.secondary, '#fff'], 5)
      }
  },
  'emerald-constructs': (b) => {
    const { c, t, r, s, w, h, seed } = b
    const x = w + r * 0.62,
      y = h + r * 0.58
    if (b.back) {
      glow(c, x * 1.4, y * 1.5, s.secondary, 0.8 * s.glow * (1 - t))
      c.save()
      // A machine of hard light: built wedge by wedge, set turning, then flung apart.
      c.scale(1, y / x)
      const teeth = 12,
        turn = t * t * 2.6
      for (let i = 0; i < teeth; i++) {
        const born = span(t, (i / teeth) * 0.16, 0.09),
          leave = span(t, 0.42 + noise(i, seed) * 0.2, 0.36)
        if (born <= 0 || leave >= 1) continue
        const step = tau / teeth
        for (const [r0, r1, spin, tone] of [
          [0.4, 0.72, -turn * 1.5, '#0b7a45'],
          [0.75, 1, turn, '#12a35f'],
          [1, 1.17, turn, '#25d481'],
        ] as const) {
          const a = i * step - tau / 4 + spin,
            mid = a + step / 2,
            fly = lerp(0.6, 0, ease(born)) + ease(leave) * (0.35 + r0 * 0.6)
          const tooth = r0 === 1 ? 0.1 : 0.02
          c.save()
          c.globalAlpha *= (1 - leave) * 0.86
          c.translate(Math.cos(mid) * x * fly, Math.sin(mid) * x * fly)
          ink(c, sector(x * r0, x * r1, a + tooth, a + step - tooth), tone, s.secondary, 0.8)
          c.restore()
        }
      }
      // The pulse that sets it going.
      const wave = span(t, 0.02, 0.5)
      if (wave < 1) {
        c.strokeStyle = '#d5ffe9'
        c.lineWidth = 7 * (1 - wave)
        c.beginPath()
        c.arc(0, 0, x * (0.4 + ease(wave) * 1.1), 0, tau)
        c.stroke()
      }
      c.restore()
    } else
      for (let i = 0; i < 14; i++) {
        const u = span(t, noise(i, seed + 4) * 0.35, 0.62)
        if (u <= 0 || u >= 1) continue
        const a = noise(i, seed) * tau + u * 1.3,
          d = ease(u) * (0.5 + noise(i, seed + 1) * 0.8),
          q = (7 + noise(i, seed + 2) * 11) * (1 - u)
        const px = Math.cos(a) * (w + r * d),
          py = Math.sin(a) * (h + r * 0.8 * d)
        if (Math.abs(py) < h && Math.abs(px) < w) continue
        const thin = Math.abs(Math.cos(t * 14 + i)) * 0.55 + 0.1
        ink(
          c,
          poly([
            [px, py - q * 1.5],
            [px + q * thin, py],
            [px, py + q],
            [px - q * thin, py],
          ]),
          '#49ffb0d8',
          '#eafff5',
          0.7,
        )
      }
  },
  'amazon-warrior': (b) => {
    const { c, s, r, t, w, h, seed } = b
    const x = w + r * 0.9,
      y = h + r * 0.76
    if (b.back) {
      glow(c, x, y, s.secondary, 0.75 * s.glow * (1 - t))
      // Sparks off the bracers fly the whole way out.
      for (let i = 0; i < 26; i++) {
        const u = span(t, noise(i, seed) * 0.16, 0.45 + noise(i, seed + 1) * 0.35)
        if (u <= 0 || u >= 1) continue
        const a = (i / 26) * tau + noise(i, seed + 2) * 0.3,
          d0 = 0.35 + ease(u) * 0.85,
          d1 = d0 + 0.34 * (1 - u)
        c.fillStyle = i % 3 ? s.primary : '#fff6cf'
        c.fill(
          blade(
            [
              [Math.cos(a) * x * d1, Math.sin(a) * y * d1],
              [Math.cos(a) * x * d0, Math.sin(a) * y * d0],
            ],
            (q) => 10 * (1 - u) * (1 - q),
          ),
        )
      }
      // The shield spins up behind it, then opens.
      const open = span(t, 0.3, 0.45)
      if (open < 1) {
        c.save()
        c.rotate(ease(t * 1.5) * 2.4)
        const size = r * 0.55 + h
        ink(
          c,
          star(8, size * pop(t, 0.12), size * pop(t, 0.12), 0.66, 3.2, open),
          '#7a1220',
          s.secondary,
          1.6,
        )
        c.restore()
      }
    }
    // The lasso passes behind the control, then in front. It whirls wide, bites, and is thrown clear.
    const bite = Math.sin(Math.PI * span(t, 0.12, 0.42)),
      off = span(t, 0.52, 0.44)
    for (let k = 0; k < 2; k++) {
      const grow = pop(t, 0.12) * (1.18 - bite * 0.24 + off * 0.9)
      const rx = (w + 26 + k * 20) * grow,
        ry = (h * 0.75 + 15 + k * 11) * grow
      c.save()
      c.rotate((k ? 0.3 : -0.3) * Math.cos(t * 9 + k) + off * (k ? 0.5 : -0.5))
      const rope = crescent(rx, ry, b.back ? Math.PI : 0, b.back ? tau : Math.PI, 8 * (1 - off), 0.12)
      if (off < 1) ink(c, rope, s.secondary, '#4b2a02', 1.8)
      c.clip(rope)
      c.strokeStyle = '#9a5b08'
      c.lineWidth = 2
      c.beginPath()
      for (let i = 0; i < 70; i++) {
        const a = (i / 70) * tau + t * 7 * (k ? -1 : 1),
          px = Math.cos(a) * rx,
          py = Math.sin(a) * ry
        c.moveTo(px - 5, py - 5)
        c.lineTo(px + 5, py + 5)
      }
      c.stroke()
      c.restore()
    }
    if (!b.back)
      // A glint runs along the edge of the blow.
      for (let i = 0; i < 3; i++) {
        const u = span(t, i * 0.16, 0.3)
        if (u <= 0 || u >= 1) continue
        const q = (38 - i * 8) * Math.sin(Math.PI * u ** 0.5)
        const glints: XY[] = [
          [w * 0.8, -h],
          [-w * 0.95, h],
          [w * 1.05, h * 0.9],
        ]
        const at = glints[i]
        c.save()
        c.translate(at[0], at[1])
        c.rotate(u * 1.2)
        ink(c, twinkle(0, 0, q), '#fff', s.primary, 1.6)
        c.restore()
      }
  },
  'ocean-king': (b) => {
    const { c, r, s, t, w, h, seed } = b
    if (b.back) {
      glow(c, w + r, h + r * 0.8, s.primary, 0.55 * s.glow * (1 - t))
      // Two walls of water climb, roll in over the control and fall away as foam.
      for (const [d, k, late, tone, crest] of [
        [1, 1, 0, '#04506e', s.primary],
        [-1, 0.86, 0.1, '#06698a', s.secondary],
      ] as const) {
        const u = span(t, late, 0.8),
          up = ease(u * 3.4),
          roll = span(u, 0.26, 0.42) ** 1.4,
          sink = span(u, 0.5, 0.5)
        if (u <= 0 || sink >= 1) continue
        const x = w + r * 0.78 * k,
          y = (h + r * 0.95 * k) * up * (1 - sink) ** 1.3,
          shift = -d * roll * x * 0.55 + Math.sin(t * 16) * 3
        const wave = new Path2D()
        wave.moveTo(-d * x, h + 22)
        wave.bezierCurveTo(-d * x * 0.5, h + 8, d * x * 0.1 + shift, h - y * 0.3, d * x * 0.34 + shift, h - y)
        wave.bezierCurveTo(
          d * x * 0.42 + shift * 1.5,
          h - y * 1.55,
          d * x * 1.1 + shift * 1.5,
          h - y * 1.5,
          d * x * 1.04 + shift,
          h - y * 0.85,
        )
        wave.bezierCurveTo(
          d * x * 0.95 + shift,
          h - y * 1.15,
          d * x * 0.7 + shift,
          h - y * 1.05,
          d * x * 0.72 + shift * 0.6,
          h - y * 0.6,
        )
        wave.bezierCurveTo(d * x * 0.74, h - y * 0.1, d * x, h, d * x * 1.2, h + 22)
        wave.closePath()
        ink(c, wave, tone, K, 2.2)
        c.save()
        c.clip(wave)
        c.strokeStyle = crest
        c.lineWidth = 5
        // Light runs up the face of the wave.
        c.setLineDash([46, 26])
        c.lineDashOffset = -t * 520
        for (let i = 1; i < 5; i++) {
          c.beginPath()
          c.moveTo(-d * x + i * d * 24, h + 26)
          c.bezierCurveTo(
            -d * x * 0.3,
            h + 8,
            d * x * (0.14 + i * 0.05) + shift,
            h - y * 0.2,
            d * x * (0.34 + i * 0.07) + shift,
            h - y * 1.02,
          )
          c.stroke()
        }
        c.restore()
        for (let i = 0; i < 11; i++) {
          const v = (i / 11 + t * 1.6) % 1,
            fx = d * x * lerp(0.36, 1.08, v) + shift * 1.25,
            fy = h - y * (1.02 + Math.sin(v * Math.PI) * 0.36) + sink * 26 * noise(i, seed)
          const q = (5 + noise(i, seed) * 6) * (1 - sink) * up * Math.sin(Math.PI * (0.15 + v * 0.7))
          if (q < 0.8) continue
          c.fillStyle = K
          c.beginPath()
          c.arc(fx, fy, q + 1.6, 0, tau)
          c.fill()
          c.fillStyle = '#f2ffff'
          c.beginPath()
          c.arc(fx, fy, q, 0, tau)
          c.fill()
        }
      }
      // What is left runs out across the floor.
      for (let i = 0; i < 3; i++) {
        const u = span(t, 0.38 + i * 0.13, 0.36)
        if (u <= 0 || u >= 1) continue
        c.save()
        c.translate(0, h + 14)
        const rx = w * 0.6 + r * 1.3 * ease(u)
        ink(
          c,
          crescent(rx, rx * 0.2, 0, tau * 0.999, 7 * (1 - u), 0.1),
          i % 2 ? s.secondary : '#f2ffff',
          K,
          0.8,
        )
        c.restore()
      }
    } else {
      for (let i = 0; i < 20; i++) {
        const u = span(t, noise(i, seed + 6) * 0.4, 0.5)
        if (u <= 0 || u >= 1) continue
        const x = (noise(i, seed) - 0.5) * 2 * (w * 0.8 + r * 1.1 * u),
          y = h - r * (1.3 + noise(i, seed + 1) * 1.3) * u * (1 - u) * 2.6 + u * u * 30
        const q = (3 + noise(i, seed + 2) * 5) * (1 - u * 0.7)
        if (Math.abs(x) < w && Math.abs(y) < h) continue
        const drop = new Path2D()
        drop.moveTo(x, y - q * 2.2)
        drop.bezierCurveTo(x + q * 1.5, y, x + q, y + q, x, y + q)
        drop.bezierCurveTo(x - q, y + q, x - q * 1.5, y, x, y - q * 2.2)
        ink(c, drop, '#d9ffff', s.primary, 1.2)
      }
      // Foam laps the lower rim, clear of the label.
      const lap = Math.sin(Math.PI * span(t, 0, 0.8))
      if (lap > 0.05) {
        c.save()
        c.translate(Math.sin(t * 9) * 12, h - 2)
        ink(c, crescent(w + 22 * lap, 14, 0.1, Math.PI - 0.1, 12 * lap), '#f2ffff', K, 0)
        c.restore()
      }
    }
  },
  'chaos-carnival': (b) => {
    const { c, t, r, s, w, h, seed } = b
    if (b.back) {
      // The big top spins up, winds itself tighter and is thrown off from the middle.
      const x = w + r * 0.72,
        y = h + r * 0.66,
        k = pop(t, 0.14) * (1 + t * 0.2),
        spin = t * 4.2,
        twist = 0.35 + t * 1.5
      for (let i = 0; i < 16; i++) {
        const out = span(t, 0.26 + (i % 4) * 0.06, 0.52)
        if (out >= 1) continue
        const arm = Array.from({ length: 9 }, (_, j): XY => {
          const u = lerp(out, 1, j / 8),
            a = (i / 16) * tau + u * twist + spin
          return [Math.cos(a) * x * u * k, Math.sin(a) * y * u * k]
        })
        ink(
          c,
          blade(
            arm,
            (u) => lerp(out, 1, u) * tau * ((x + y) / 2) * 0.062 * (1 - out) * (out ? Math.min(1, u * 5) : 1),
          ),
          i % 2 ? '#1a0626' : i % 4 ? s.secondary : s.primary,
          K,
          0.6,
        )
      }
      return
    }
    // A full hand goes up in the air and comes down somewhere else.
    for (let i = 0; i < 11; i++) {
      const u = span(t, (i % 4) * 0.05, 0.82)
      if (u <= 0 || u >= 1) continue
      const a = -Math.PI * (0.04 + (i / 10) * 0.92),
        d = ease(u * 1.3)
      const x = Math.cos(a) * (w * 0.8 + r * 1.15 * d),
        y = Math.sin(a) * (h * 0.7 + r * (0.8 + noise(i, seed) * 0.5) * d) + r * 1.9 * u ** 2.4
      if (Math.abs(x) < w && Math.abs(y) < h) continue
      const size = 1.05 * (1 - span(u, 0.72, 0.28))
      c.save()
      c.translate(x, y)
      c.rotate(a + Math.PI / 2 + u * (i % 2 ? 9 : -9))
      const face = Math.cos(u * 17 + i)
      c.scale(Math.max(0.08, Math.abs(face)) * size, size)
      const card = new Path2D()
      card.roundRect(-11, -16, 22, 32, 3)
      ink(c, card, face > 0 ? '#fdfbff' : s.primary, K, 1.8)
      c.fillStyle = face < 0 ? s.secondary : i % 2 ? '#d4132f' : '#1a0626'
      c.fill(
        i % 2 || face < 0
          ? poly([
              [0, -9],
              [6, 0],
              [0, 9],
              [-6, 0],
            ])
          : star(4, 9, 9, 0.4, seed),
      )
      c.restore()
    }
  },
  'cosmic-tyrant': (b) => {
    const { c, s, r, t, w, h, seed } = b
    if (b.back) {
      glow(c, w + r, h + r * 0.8, s.primary, 0.8 * s.glow * (1 - t))
      // Weight, drawn as rings that close in from above.
      for (let i = 0; i < 4; i++) {
        const u = span(t, i * 0.13, 0.42)
        if (u <= 0 || u >= 1) continue
        const rx = lerp(w + r * 1.35, w * 0.9, ease(u))
        c.save()
        c.translate(0, lerp(-r * 0.75, h + 6, u ** 1.5))
        c.globalAlpha *= Math.sin(Math.PI * u)
        ink(c, crescent(rx, rx * 0.2, 0, tau * 0.999, 3 + 7 * u, 0.1), s.secondary, '#2a0502', 1.4)
        c.restore()
      }
      shards(b, 15, '#220a0e')
    }
    // Beams that turn square corners and still find you.
    const paths: XY[][] = [
      [
        [-w - r * 1.1, -h - r * 0.62],
        [-w - r * 0.3, -h - r * 0.62],
        [-w - r * 0.3, h + r * 0.3],
        [-w * 0.55, h + r * 0.3],
        [-w * 0.55, h + 4],
      ],
      [
        [w + r * 1.1, h + r * 0.62],
        [w + r * 0.34, h + r * 0.62],
        [w + r * 0.34, -h - r * 0.36],
        [w * 0.5, -h - r * 0.36],
        [w * 0.5, -h - 4],
      ],
    ]
    paths.forEach((path, i) => {
      const total = path.slice(1).reduce((n, p, j) => n + Math.hypot(p[0] - path[j][0], p[1] - path[j][1]), 0)
      const lead = span(t, 0.04 + i * 0.1, 0.24),
        tail = span(t, 0.24 + i * 0.1, 0.26)
      if (b.back && lead > 0 && tail < 1) {
        c.save()
        c.lineJoin = 'miter'
        // The beam is a length of light that runs along the path and is used up.
        c.setLineDash([Math.max(0.01, total * (lead - tail)), total * 2])
        c.lineDashOffset = -total * tail
        const line = new Path2D('M' + path.map((p) => p.join(' ')).join('L'))
        for (const [color, width] of [
          [K, 17],
          [s.primary, 13],
          [s.secondary, 7],
          ['#fff1dc', 2.6],
        ] as const) {
          c.strokeStyle = color
          c.lineWidth = width
          c.stroke(line)
        }
        c.restore()
      }
      const burn = span(t, 0.27 + i * 0.1, 0.36)
      if (!b.back && burn > 0 && burn < 1) {
        const [x, y] = path[4],
          q = 40 * (1 - burn) * pop(burn, 0.2)
        c.save()
        c.translate(x, y)
        c.rotate(burn * 2)
        ink(c, star(8, q, q, 0.42, seed + i + Math.floor(t * 22)), '#fff1dc', s.primary, 2.4)
        c.restore()
        c.fillStyle = s.secondary
        for (let j = 0; j < 3; j++)
          c.fill(
            bolt(
              [x, y],
              [
                x + (i ? 1 : -1) * (24 + j * 22) * (0.5 + burn),
                y + (i ? -1 : 1) * (34 - j * 14) * (0.5 + burn),
              ],
              7 * (1 - burn),
              seed + i + j + Math.floor(t * 18),
              4,
            ),
          )
      }
    })
  },
  // Ice grows out of it in a moment and stands there. Then something taps it.
  'absolute-zero': (b) => {
    const { c, t, r, w, h, s, seed } = b
    const crack = span(t, 0.56, 0.4)
    if (b.back) {
      glow(c, w + r, h + r, s.secondary, 0.65 * s.glow * ease(t * 6) * (1 - crack))
      for (let i = 0; i < 7; i++) {
        const a = noise(i, seed + 8) * tau,
          d = 0.7 + noise(i, seed + 9) * 0.55
        flake(
          c,
          Math.cos(a) * (w + r * d),
          Math.sin(a) * (h + r * d * 0.8) + t * 60,
          (9 + noise(i, seed) * 12) * ease(t * 4) * (1 - span(t, 0.7, 0.28)),
          t * (i % 2 ? 2 : -2),
          '#eafcff',
        )
      }
    }
    const n = b.back ? 24 : 9
    for (let i = 0; i < n; i++) {
      // In front, only icicles that hang from the lower edge.
      const a = b.back
          ? ((i + noise(i, seed) * 0.6) / n) * tau
          : Math.PI / 2 + (noise(i, seed + 4) - 0.5) * 0.2,
        late = b.back ? noise(i, seed + 1) * 0.1 : 0.05 + noise(i, seed + 1) * 0.12
      const grow = pop(span(t, late, 0.16), 0.9),
        fall = span(crack, noise(i, seed + 2) * 0.3, 0.7),
        long =
          (b.back ? r * (0.42 + noise(i, seed + 3) * 0.66) : 9 + noise(i, seed + 3) * 20) * grow * (1 - fall)
      const wide = (b.back ? 8 + noise(i, seed + 5) * 9 : 3.4) * Math.min(1, grow) * (1 - fall * 0.6)
      const x = b.back ? Math.cos(a) * w * 0.86 : lerp(-w * 0.92, w * 0.92, (i + 0.5) / n),
        y = b.back ? Math.sin(a) * h * 0.74 : h - 1
      crystal(
        c,
        x + Math.cos(a) * r * 0.75 * ease(fall),
        y + Math.sin(a) * r * 0.5 * ease(fall) + fall * fall * r * 0.9,
        a + fall * (noise(i, seed + 6) - 0.5) * 5,
        long,
        wide,
        K,
      )
    }
    if (b.back && crack > 0 && crack < 0.7) {
      const k = crack / 0.7
      ink(
        c,
        crescent(w + r * (0.5 + k), h + r * (0.4 + k * 0.8), 0, tau * 0.999, 9 * (1 - k), 0.1),
        '#fff',
        K,
        1,
      )
    }
  },
  // Vines feel their way out, flower, and pull back in.
  'poison-garden': (b) => {
    const { c, t, r, w, h, s, seed } = b
    if (b.back) glow(c, w + r, h + r, s.primary, 0.6 * s.glow * ease(t * 5) * (1 - span(t, 0.7, 0.28)))
    const n = b.back ? 11 : 4,
      wilt = span(t, 0.66, 0.32)
    for (let i = 0; i < n; i++) {
      const late = noise(i, seed + 1) * 0.14,
        k = ease(span(t, late, 0.42)) * (1 - wilt ** 1.6)
      if (k < 0.04) continue
      const way = i % 2 ? 1 : -1,
        // The ones in front stay along the edges, clear of the label.
        a0 = b.back ? ((i + noise(i, seed) * 0.5) / n) * tau : [-2.5, -0.6, 0.6, 2.5][i],
        step = (r * (b.back ? 1.25 : 0.55) * (0.75 + noise(i, seed + 2) * 0.5)) / 26
      let x = Math.cos(a0) * w * (b.back ? 0.88 : 1),
        y = Math.sin(a0) * h * (b.back ? 0.8 : 1.05)
      const stem: XY[] = [[x, y]],
        aim: number[] = [a0]
      for (let j = 1; j <= Math.floor(26 * k); j++) {
        const u = j / 26,
          a = a0 + way * (u ** 2.2 * 5.2 - 0.5 * Math.sin(u * 5)) + Math.sin(t * 9 + i) * 0.1 * u
        x += Math.cos(a) * step
        y += Math.sin(a) * step
        stem.push([x, y])
        aim.push(a)
      }
      if (stem.length < 3) continue
      ink(
        c,
        blade(stem, (u) => (b.back ? 12 : 6) * (1 - u * 0.8)),
        '#2f9a45',
        K,
        1.6,
      )
      for (const [q, j] of [6, 11, 16].entries())
        if (stem[j])
          leaf(
            c,
            stem[j][0],
            stem[j][1],
            (b.back ? 10 : 6) * Math.min(1, (stem.length - j) / 5),
            aim[j] + (q % 2 ? 0.9 : -0.9),
            q % 2 ? '#62cf5c' : '#3fb551',
            K,
          )
      const bloom = pop(span(t, late + 0.26, 0.22), 0.9) * (1 - wilt)
      const end = stem[stem.length - 1]
      if (b.back || i % 2)
        flower(
          c,
          end[0],
          end[1],
          (b.back ? 15 : 9) * bloom * (0.8 + noise(i, seed + 3) * 0.5),
          t * 2 * way + i,
          [s.secondary, '#ff9ccb', '#ffe36b'],
          K,
        )
    }
    if (!b.back) return
    for (let i = 0; i < 12; i++) {
      const u = span(t, 0.3 + noise(i, seed + 5) * 0.2, 0.5)
      if (u <= 0 || u >= 1) continue
      const a = noise(i, seed + 6) * tau
      leaf(
        c,
        Math.cos(a) * (w + r * (0.5 + u * 0.6)) + Math.sin(u * 9 + i) * 12,
        Math.sin(a) * (h + r * 0.6) + u * u * r * 0.7,
        7 * (1 - u) + 2,
        u * 8 + i,
        i % 2 ? s.secondary : '#ffb8da',
        K,
      )
    }
  },
  // A whole quiver, from every side, and every one of them hits.
  'emerald-archer': (b) => {
    if (!b.back) return
    const { c, t, r, w, h, s, seed } = b
    ;[1, 0.72, 0.44].forEach((k, i) => {
      const open = ease(span(t, i * 0.05, 0.2)),
        thin = 1 - span(t, 0.38 + i * 0.05, 0.4)
      if (thin <= 0) return
      ink(
        c,
        crescent((w + r * 0.95 * k) * open, (h + r * 0.85 * k) * open, 0, tau * 0.999, r * 0.17 * thin, 0.06),
        i % 2 ? '#f2f7e4' : s.primary,
        K,
        1.6,
      )
    })
    const n = 13
    for (let i = 0; i < n; i++) {
      const a = ((i + noise(i, seed) * 0.7) / n) * tau,
        when = 0.02 + ((i * 5) % n) * 0.024,
        fly = span(t, when, 0.07),
        drop = span(t, 0.62 + noise(i, seed + 1) * 0.12, 0.26)
      if (fly <= 0 || drop >= 1) continue
      const rim: XY = [Math.cos(a) * (w - 3), Math.sin(a) * (h - 3)],
        aim = Math.atan2(Math.sin(a) * (h + r * 0.7), Math.cos(a) * (w + r * 0.7)),
        away = r * 3.2 * (1 - fly) - 5
      const x = rim[0] + Math.cos(aim) * away,
        y = rim[1] + Math.sin(aim) * away
      if (fly < 1)
        ink(
          c,
          blade(
            [
              [x + Math.cos(aim) * r * 1.5, y + Math.sin(aim) * r * 1.5],
              [x, y],
            ],
            (u) => 9 * u,
          ),
          s.secondary,
          K,
          1,
        )
      const since = Math.max(0, t - when - 0.07),
        shiver = Math.sin(since * 130) * 0.16 * Math.exp(-since * 13)
      arrow(
        c,
        x + Math.cos(aim) * drop * 20,
        y + Math.sin(aim) * drop * 20 + drop * drop * r * 1.3,
        aim + Math.PI + shiver + drop * (i % 2 ? 1.6 : -1.6),
        r * (0.5 + noise(i, seed + 2) * 0.16),
        i % 3 ? s.primary : s.secondary,
        K,
        1 - drop * 0.5,
      )
    }
  },
  // Gas, and in the gas a face, and out of the face the crows.
  'fear-toxin': (b) => {
    const { c, t, r, w, h, s, seed } = b
    if (b.back) {
      glow(c, w + r * 1.1, h + r * 1.1, s.primary, 0.8 * s.glow * (1 - t))
      for (let i = 0; i < 13; i++) {
        const a = (i / 13) * tau + t * 1.4 + noise(i, seed),
          d = ease(t * 2.6) * (0.4 + noise(i, seed + 1) * 0.6),
          q =
            (17 + noise(i, seed + 2) * 24) *
            ease(t * 6) *
            (1 - span(t, 0.42 + noise(i, seed + 3) * 0.2, 0.36))
        puff(
          c,
          Math.cos(a) * (w * 0.8 + r * d),
          Math.sin(a) * (h * 0.7 + r * d * 0.8) - t * 26,
          q,
          i % 3 ? '#9a5a1c' : '#a9c832',
          i % 3 ? '#4f2a0c' : '#5b7413',
          K,
          i + t * 2,
        )
      }
      // It is there for a few frames at a time.
      const seen = t > 0.1 && t < 0.62 && Math.sin(t * 61 + seed) > -0.55
      if (seen) {
        const k = 0.86 + t * 0.5,
          x = (w + r * 0.62) * k,
          y = (h + r * 0.72) * k
        c.fillStyle = s.secondary
        for (const d of [-1, 1])
          c.fill(
            poly([
              [d * x * 0.62, -y * 0.3],
              [d * x * 1.06, -y * 0.74],
              [d * x * 1.0, -y * 0.3],
              [d * x * 0.8, -y * 0.12],
            ]),
          )
        const grin: XY[] = Array.from({ length: 15 }, (_, i) => {
          const u = (i / 14) * 2 - 1
          return [u * x * 0.74, y * (0.86 - u * u * 0.34) + (i % 2 ? 9 : -7)]
        })
        c.fill(blade(grin, (u) => 9 * Math.sin(Math.PI * u) ** 0.5))
        // Stitches.
        c.strokeStyle = s.secondary
        c.lineWidth = 2.4
        for (const [px, py] of grin.filter((_, i) => i % 2))
          c.stroke(new Path2D(`M${px} ${py - 13}V${py + 9}`))
      }
      return
    }
    for (let i = 0; i < 9; i++) {
      const u = span(t, 0.1 + noise(i, seed + 5) * 0.26, 0.58)
      if (u <= 0 || u >= 1) continue
      const a = -Math.PI * noise(i, seed + 6),
        far = 0.3 + ease(u) * 1.3
      const x = Math.cos(a) * (w + r * far),
        y = -h - 12 + Math.sin(a) * r * far * 0.9
      ink(
        c,
        crow(x, y, (10 + noise(i, seed + 7) * 12) * Math.sin(Math.PI * u) ** 0.5, t * 44 + i * 2),
        '#0a0b10',
        i % 2 ? s.primary : '#5d6b20',
        1,
      )
    }
  },
}
