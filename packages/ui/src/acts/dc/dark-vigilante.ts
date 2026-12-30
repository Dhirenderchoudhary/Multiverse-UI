import { ease, ink, noise, poly, star, tau, type XY } from '../../render/brush'
import { kick, others, span, type Act } from '../stage'

/** The lights go out. Only the searchlight under the cursor shows anything, and something is in there. */
export const darkVigilante: Act = (a) => {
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
}
