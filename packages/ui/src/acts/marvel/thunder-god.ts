import { blast, noise, strike, tau, type XY } from '../../render/brush'
import { inkOf, inside, kick, now, others, span, type Act, type Piece } from '../stage'

/** One bolt from the sky, then it jumps from element to element. */
export const thunderGod: Act = (a) => {
  const { s, front: c, hit, box, seed } = a
  const left = others(a),
    chain: Piece[] = []
  let at: XY = hit
  while (left.length) {
    left.sort((p, q) => Math.hypot(p.x - at[0], p.y - at[1]) - Math.hypot(q.x - at[0], q.y - at[1]))
    const next = left.shift()!
    chain.push(next)
    at = [next.x, next.y]
  }
  const gap = Math.min(110, 900 / chain.length),
    alive = new Set<Piece>()
  a.at(170, () => {
    a.flash()
    a.stop(80)
    a.shake(26)
    a.cue('boom', 1.1)
    a.cue('zap', 1)
    if (a.hero) kick(a.hero, 900, Math.PI / 2)
  })
  chain.forEach((p, i) => {
    const when = 270 + i * gap
    a.at(when, () => {
      alive.add(p)
      p.filter = 'brightness(1.7) contrast(1.4)'
      a.shake(7)
      a.cue('zap', 0.7, 0.8 + (i % 5) * 0.14)
    })
    a.at(when + 330, () => {
      alive.delete(p)
      p.filter = ''
    })
  })
  return {
    ms: 270 + chain.length * gap + 400,
    say: 170,
    step() {
      for (const p of alive) {
        p.p.x = (Math.random() - 0.5) * 16
        p.p.y = (Math.random() - 0.5) * 12
        p.p.r = (Math.random() - 0.5) * 7
      }
    },
    front(m) {
      const beat = seed + Math.floor(m / 45),
        tone: [string, string, string] = [inkOf(s), s.primary, '#eaffff']
      if (inside(m, 110, 330)) {
        const w = 46 * (1 - span(m, 170, 270))
        strike(c, [hit[0] + 90, Math.min(-20, box.y - 80)], hit, w, beat, tone, 9)
        strike(
          c,
          [hit[0] - 60, Math.min(-20, box.y - 80)],
          [hit[0] - 10, hit[1]],
          w * 0.45,
          beat + 3,
          tone,
          8,
        )
        c.save()
        c.translate(hit[0], hit[1])
        blast(c, 330, 230, span(m, 150, 290), seed, s.secondary, inkOf(s), '#fff', 16)
        c.restore()
      }
      chain.forEach((p, i) => {
        const when = 270 + i * gap
        if (!inside(m, when, 340)) return
        const from: XY = i ? now(chain[i - 1]) : hit,
          w = 17 * (1 - span(m, when, 340) ** 2)
        strike(c, from, now(p), w, beat + i, tone, 7)
        for (let j = 0; j < 3; j++) {
          const e = noise(j, beat + i) * tau
          strike(
            c,
            now(p),
            [p.x + Math.cos(e) * (p.w * 0.5 + 40), p.y + Math.sin(e) * (p.h * 0.5 + 34)],
            w * 0.5,
            beat + j,
            tone,
            4,
          )
        }
      })
    },
  }
}
