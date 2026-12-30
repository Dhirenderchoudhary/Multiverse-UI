import { crescent, ease, ink, lerp, noise, poly, tau, type XY } from '../../render/brush'
import { crystal, flake } from '../../render/props'
import { byDistance, inkOf, kick, now, rest, smooth, span, type Act } from '../stage'

/** The cold spreads. Everything stops, properly stops, and for a second it is beautiful. */
export const absoluteZero: Act = (a) => {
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
}
