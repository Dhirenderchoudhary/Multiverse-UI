import { useId, useRef, useState } from 'react'
import { clamp, vars, type ControlProps } from '../controls/shared'
import { DT, mix, pressKey, Spring, useImpact, useParts, usePull, useSim } from './engine'

const DRAWN = 150,
  STICK = 9

/** Slide to confirm. Pull the grip until the blade is free and it cuts the label in two. */
export function KatanaSlide({
  options,
  label = 'Pull to confirm',
  doneLabel = 'Confirmed',
  onConfirm,
}: ControlProps & { label?: string; doneLabel?: string; onConfirm?: () => void }) {
  const id = 'mv' + useId().replace(/[^\w-]/g, '')
  const host = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement>(null)
  const parts = useParts(),
    impact = useImpact(options, host, svg)
  const [done, setDone] = useState(false)
  const s = useRef({
    out: new Spring(0, 420, 30),
    held: false,
    from: 0,
    loose: false,
    cut: 0,
    glint: new Spring(0, 90, 11),
    cord: new Spring(0, 70, 3.4),
    slip: new Spring(0, 500, 24),
    flash: 1,
    fresh: 1,
  }).current
  function strike() {
    if (s.cut) return
    s.held = false
    s.cut = DT
    s.out.k = 900
    s.out.to = DRAWN * 1.12
    s.fresh = 1
    impact.sound('slash', 1)
    wake()
  }
  const wake = useSim(
    options,
    () => {
      let busy = false
      const was = s.out.x
      busy = s.out.step() || busy
      const v = s.out.v
      s.cord.v -= (v * DT) / 0.6
      s.glint.to = clamp(s.out.x / DRAWN, 0, 1)
      // Home with a click.
      if (!s.held && !s.cut && was > 2 && s.out.x <= 2 && s.out.to === 0) {
        s.slip.v = -190
        s.loose = false
        s.out.x = 0
        s.out.v = 0
        impact.sound('clang', 0.5, 1.7)
      }
      if (s.cut) {
        busy = true
        const t = s.cut
        s.cut += DT
        if (t < 0.13 && s.cut >= 0.13) {
          s.flash = 0
          setDone(true)
          impact.hit(220, 80, { finale: true, held: 600 })
          onConfirm?.()
        }
        if (t < 0.95 && s.cut >= 0.95) {
          s.out.k = 150
          s.out.to = 0
          s.fresh = 0
        }
        if (t >= 0.95 && s.out.x < 12) {
          s.cut = 0
          s.out.k = 420
        }
      }
      for (const k of ['flash', 'fresh'] as const)
        if (s[k] < 1) {
          s[k] = Math.min(1, s[k] + DT / (k === 'flash' ? 0.75 : 0.4))
          busy = true
        }
      for (const p of [s.glint, s.cord, s.slip]) busy = p.step() || busy
      return busy
    },
    () => {
      const d = Math.max(0, s.out.x)
      parts.set('grip', { transform: `translate(${d * 0.54 + Math.max(0, s.slip.x) * 0.2} 0)` })
      parts.set('saya', { transform: `translate(${-d * 0.46 + s.slip.x * 0.3} 0)` })
      parts.set('cord', { transform: `rotate(${clamp(s.cord.x * 3, -70, 70)} 196 70)` })
      parts.set('sheen', { x1: 80 + s.glint.x * 170 - 40, x2: 80 + s.glint.x * 170 + 34 })
      const f = s.flash,
        fall = f * f
      // Both halves of the label slide along the cut, then drop.
      for (const [k, side] of [
        ['half1', -1],
        ['half2', 1],
      ] as const)
        parts.set(k, {
          transform: `translate(${side * (14 * Math.sqrt(f) + 26 * f)} ${side * -3 * Math.sqrt(f) + fall * 74})rotate(${side * f * 17} 220 146)`,
          opacity: s.cut && s.flash < 1 ? 1 - Math.max(0, f - 0.6) * 2.5 : 0,
        })
      parts.set('whole', {
        opacity: s.cut && s.cut > 0.13 ? 0 : 1,
        transform: `translate(0 ${(1 - s.fresh) * -10})`,
      })
      parts.set('next', { opacity: s.cut > 0.13 ? clamp((s.cut - 0.3) * 6, 0, 1) : 0 })
      const line = s.cut ? clamp((s.cut - 0.06) / 0.08, 0, 1) : 0
      parts.set('line', {
        d:
          line && f < 1
            ? `M440 22Q${mix(440, 222, line)} ${mix(22, 86, line)} ${mix(440, 4, line)} ${mix(22, 160, line)}Q${mix(440, 222, line)} ${mix(22, 86, line) + 15 * (1 - f)} 440 22Z`
            : '',
        opacity: f < 1 ? 1 - f : line,
      })
      parts.set('petals', {
        opacity: f < 1 ? Math.min(1, (1 - f) * 2.2) : 0,
        transform: `translate(${-46 * f} ${40 * f})rotate(${f * 14} 220 80)`,
      })
    },
  )
  const pull = usePull(svg, {
    start(p) {
      if (s.cut) return
      s.held = true
      s.from = p.x - s.out.x
      if (done) setDone(false)
      s.out.to = Math.max(s.out.to, 3)
      wake()
    },
    move(p) {
      if (!s.held) return
      const d = p.x - s.from
      // The guard sticks for a moment, then gives.
      if (!s.loose && d > STICK + 10) {
        s.loose = true
        s.slip.v = 160
        impact.sound('snap', 0.5, 1.5)
      }
      s.out.to = s.loose ? clamp(d, 0, DRAWN) : clamp(d * 0.35, 0, STICK)
      if (d > DRAWN * 0.86) strike()
      wake()
    },
    end(_, how) {
      if (!s.held) return
      s.held = false
      // A tap shows that it slides, and does nothing else.
      if (how === 'tap') s.out.v = 460
      s.out.to = 0
      wake()
    },
  })
  const strip = 'M100 124L342 120 338 166 104 169Z'
  return (
    <div ref={host} className="mv-c mv-gear mv-katana" data-mv-own data-done={done || undefined}>
      <svg ref={svg} viewBox="0 0 440 184">
        <defs>
          <linearGradient id={id + 'b'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8794ab" />
            <stop offset=".32" stopColor="#dfe7f3" />
            <stop offset=".5" stopColor="#ffffff" />
            <stop offset="1" stopColor="#c4d0e2" />
          </linearGradient>
          <linearGradient
            id={id + 'g'}
            ref={parts.ref('sheen')}
            gradientUnits="userSpaceOnUse"
            y1="60"
            y2="84"
          >
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".5" stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={id + 'l'}>
            <path d="M0 0H300L150 200H0Z" />
          </clipPath>
          <clipPath id={id + 'r'}>
            <path d="M300 0H440V200H150Z" />
          </clipPath>
        </defs>
        <g className="mv-katana-strip">
          <g ref={parts.ref('next')} opacity="0" className="mv-katana-next">
            <path d={strip} />
            <text x="221" y="154" textAnchor="middle">
              {doneLabel}
            </text>
          </g>
          <g ref={parts.ref('whole')} className={done ? 'mv-katana-next' : undefined}>
            <path d={strip} />
            <text x="221" y="154" textAnchor="middle">
              {done ? doneLabel : label}
            </text>
          </g>
          {(['half1', 'half2'] as const).map((k, i) => (
            <g key={k} ref={parts.ref(k)} opacity="0" aria-hidden>
              <g clipPath={`url(#${id}${i ? 'r' : 'l'})`}>
                <path d={strip} />
                <text x="221" y="154" textAnchor="middle">
                  {label}
                </text>
              </g>
            </g>
          ))}
        </g>
        <g
          role="button"
          tabIndex={0}
          aria-label={label}
          className="mv-katana-grab"
          transform="rotate(-4 220 72)"
          onKeyDown={pressKey(() => {
            setDone(false)
            strike()
          })}
          {...pull}
        >
          <rect className="mv-gear-reach" x="60" y="40" width="320" height="66" rx="14" />
          <g ref={parts.ref('grip')}>
            <path
              className="mv-katana-blade"
              fill={`url(#${id}b)`}
              d="M252 64V80H104Q90 78 82 67 94 64 108 64Z"
            />
            <path
              className="mv-katana-hamon"
              d="M96 74q7-5 13-1t13 0 13 0 13 0 13 0 13 0 13 0 13 0 13 0 13 0 13 0 13 0V80H104Q98 79 96 74Z"
            />
            <path
              className="mv-katana-sheen"
              fill={`url(#${id}g)`}
              d="M252 64V80H104Q90 78 82 67 94 64 108 64Z"
            />
            <path className="mv-katana-collar" d="M240 62H254V82H240Z" />
            <path className="mv-katana-tsuka" d="M258 60Q310 56 362 60L364 85Q310 81 258 84Z" />
            <path
              className="mv-katana-wrap"
              d="M262 60L276 83M276 59L262 84M280 59L294 83M294 58L280 83M298 58L312 82M312 58L298 82M316 58L330 83M330 58L316 82M334 58L348 83M348 59L334 83M351 59L362 80"
            />
            <path className="mv-katana-cap" d="M356 57Q370 58 371 72T358 88Q352 72 356 57Z" />
            <path className="mv-katana-guard" d="M251 46Q260 44 262 54V90Q260 100 251 98 247 72 251 46Z" />
          </g>
          <g ref={parts.ref('saya')}>
            <g ref={parts.ref('cord')} className="mv-katana-cord">
              <path d="M196 78Q191 88 197 96M198 78Q204 88 197 96M197 96L191 113M197 96L204 112" />
              <circle cx="197" cy="96" r="4.5" />
            </g>
            <path className="mv-katana-saya" d="M248 60V84H92Q70 80 66 66 74 59 92 60Z" />
            <path className="mv-katana-lacquer" d="M242 64H94Q82 63 76 67" />
            <path
              className="mv-katana-mouth"
              d="M240 58H250V86H240ZM186 58H206V86H186ZM66 66Q74 59 86 60L84 82Q70 78 66 66Z"
            />
          </g>
        </g>
        <path ref={parts.ref('line')} className="mv-katana-line" />
        <g ref={parts.ref('petals')} className="mv-katana-petals" opacity="0">
          <path d="M70 40q9-9 15 1-7 9-15-1zM150 22q8-7 13 2-7 7-13-2zM262 30q9-6 12 3-8 7-12-3zM340 58q9-8 14 1-7 8-14-1zM392 26q8-7 13 2-7 7-13-2zM110 92q8-7 12 2-7 7-12-2zM300 96q8-7 13 2-7 7-13-2zM210 12q8-6 12 2-7 6-12-2zM30 84q8-7 13 2-7 7-13-2z" />
        </g>
      </svg>
      <span className="mv-sr" role="status">
        {done ? doneLabel : ''}
      </span>
    </div>
  )
}

const DOME = { x: 126, y: 84, r: 72 },
  R = 13.5,
  FLOOR = 200
const SHELLS = ['#ff4b6e', '#ffc52e', '#2fb8ff', '#3ed17c', '#a566ff', '#ff8a34']
const PRIZES = ['Free shipping', '10% off', 'Bonus level', 'Try again', 'Gift wrap', 'Double points']
interface Ball {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  w: number
  /** Which shell and prize it holds. */
  n: number
}
/** A packed pile, so the machine looks full before anything has moved. */
const pile = (count: number): Ball[] => {
  const out: Ball[] = []
  for (let row = 0; out.length < count && row < 6; row++) {
    const y = DOME.y + DOME.r - R - 5 - row * 23.6,
      half = Math.sqrt(Math.max(0, (DOME.r - R - 1) ** 2 - (y - DOME.y) ** 2)),
      fit = Math.floor((half * 2) / 27.4) + 1
    for (let i = 0; i < fit && out.length < count; i++)
      out.push({
        x: DOME.x + (i - (fit - 1) / 2) * 27.4,
        y,
        vx: 0,
        vy: 0,
        a: (row * 97 + i * 61) % 360,
        w: 0,
        n: out.length,
      })
  }
  return out
}

/** Picks one of several things at random. Turn the crank and a capsule rolls out and pops open. */
export function CapsuleMachine({
  options,
  label = 'Turn the crank',
  prizes = PRIZES,
  onPrize,
}: ControlProps & { label?: string; prizes?: string[]; onPrize?: (prize: string) => void }) {
  const id = 'mv' + useId().replace(/[^\w-]/g, '')
  const host = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement>(null)
  const parts = useParts(),
    impact = useImpact(options, host, svg)
  const COUNT = 13
  const [out, setOut] = useState<number | null>(null)
  const [prize, setPrize] = useState<string | null>(null)
  const s = useRef({
    balls: pile(COUNT),
    crank: new Spring(0, 120, 17),
    base: 0,
    grab: 0,
    held: false,
    mode: 'idle' as 'idle' | 'drop' | 'open',
    ball: { x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0, n: 0 } as Ball,
    calm: 0,
    pop: new Spring(0, 240, 13),
    jolt: new Spring(0, 600, 16),
    still: 0,
    notch: 0,
  }).current
  function drop() {
    let low = 0
    s.balls.forEach((b, i) => {
      if (b.y - Math.abs(b.x - DOME.x) * 0.4 > s.balls[low]!.y - Math.abs(s.balls[low]!.x - DOME.x) * 0.4)
        low = i
    })
    const b = s.balls[low]!
    s.ball = { x: 158, y: 180, vx: 92 + Math.random() * 40, vy: -230, a: 0, w: 300, n: b.n }
    s.mode = 'drop'
    s.calm = 0
    s.pop.jump(0)
    // The next one falls in from the top.
    Object.assign(b, { x: DOME.x + (Math.random() - 0.5) * 50, y: DOME.y - 46, vx: 0, vy: 0 })
    setOut(b.n)
    setPrize(null)
    s.jolt.v = -120
    impact.sound('pop', 0.8, 0.8)
  }
  const wake = useSim(
    options,
    () => {
      let busy = s.crank.step()
      busy = s.jolt.step() || busy
      busy = s.pop.step() || busy
      const spin = Math.abs(s.crank.v)
      if (spin > 60) s.still = 0
      const notch = Math.floor((s.crank.x - s.base) / 45)
      if (notch > s.notch) impact.sound('snap', 0.3, 1.2 + notch * 0.06)
      s.notch = notch
      if (s.crank.x - s.base >= 356) {
        s.base += 360
        s.crank.to = s.base
        s.held = false
        s.notch = 0
        drop()
      }
      // The pile in the glass. It is only worked out while something stirs it.
      if (s.still < 240) {
        busy = true
        let fastest = 0
        for (const b of s.balls) {
          b.vy += 900 * DT
          if (spin > 60 && b.y > DOME.y + 14) {
            b.vx += (Math.random() - 0.5) * spin * 0.24
            b.vy -= Math.random() * spin * 0.12
          }
          b.x += b.vx * DT
          b.y += b.vy * DT
          b.a += b.w * DT
        }
        for (let pass = 0; pass < 2; pass++) {
          s.balls.forEach((a, i) => {
            for (let j = i + 1; j < s.balls.length; j++) {
              const b = s.balls[j]!,
                dx = b.x - a.x,
                dy = b.y - a.y,
                d = Math.hypot(dx, dy) || 0.01
              if (d >= R * 2) continue
              const nx = dx / d,
                ny = dy / d,
                push = (R * 2 - d) / 2,
                hit = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
              a.x -= nx * push
              a.y -= ny * push
              b.x += nx * push
              b.y += ny * push
              if (hit < 0) {
                const f = hit * (hit < -40 ? 0.7 : 0.5)
                a.vx += nx * f
                a.vy += ny * f
                b.vx -= nx * f
                b.vy -= ny * f
              }
            }
            const dx = a.x - DOME.x,
              dy = a.y - DOME.y,
              d = Math.hypot(dx, dy),
              edge = DOME.r - R - 1
            if (d > edge) {
              const nx = dx / d,
                ny = dy / d,
                hit = a.vx * nx + a.vy * ny
              a.x = DOME.x + nx * edge
              a.y = DOME.y + ny * edge
              if (hit > 0) {
                a.vx -= nx * hit * 1.3
                a.vy -= ny * hit * 1.3
              }
            }
          })
        }
        for (const b of s.balls) {
          b.vx *= 0.996
          b.vy *= 0.998
          b.w = mix(b.w, b.vx * 3.4, 0.05)
          fastest = Math.max(fastest, Math.hypot(b.vx, b.vy))
        }
        s.still = fastest < 14 ? s.still + 1 : 0
      }
      if (s.mode === 'drop') {
        busy = true
        const b = s.ball
        b.vy += 1300 * DT
        b.x += b.vx * DT
        b.y += b.vy * DT
        b.a += b.w * DT
        if (b.y > FLOOR - 18) {
          b.y = FLOOR - 18
          if (b.vy > 60) impact.sound('boing', clamp(b.vy / 900, 0.08, 0.4), 1.5)
          b.vy = b.vy > 50 ? -b.vy * 0.52 : 0
          b.vx *= 0.93
          if (b.vy === 0) b.vx *= 0.985
          b.w = b.vx * 3.1
        }
        if (b.x > 276) b.vx -= (b.x - 276) * 30 * DT
        if (b.vy === 0 && Math.abs(b.vx) < 24) s.calm += DT
        if (s.calm > 0.16) {
          s.mode = 'open'
          s.pop.to = 1
          s.pop.v = 9
          const won = prizes[b.n % prizes.length] ?? ''
          setPrize(won)
          onPrize?.(won)
          impact.sound('sparkle', 1)
          impact.hit(b.x, b.y - 10)
        }
      }
      return busy
    },
    () => {
      s.balls.forEach((b, i) =>
        parts.set('b' + i, {
          transform: `translate(${b.x.toFixed(2)} ${b.y.toFixed(2)})rotate(${b.a.toFixed(1)})`,
        }),
      )
      parts.set('crank', { transform: `translate(126 172)rotate(${s.crank.x})` })
      parts.set('machine', { transform: `translate(0 ${s.jolt.x * 0.4})rotate(${s.jolt.x * 0.18} 126 206)` })
      const b = s.ball,
        p = s.pop.x,
        shown = s.mode !== 'idle'
      const a = s.mode === 'open' ? mix(b.a % 360, 0, clamp(p * 1.6, 0, 1)) : b.a
      parts.set('out', { opacity: shown ? 1 : 0, transform: `translate(${b.x} ${b.y})` })
      parts.set('top', { transform: `translate(${-22 * p} ${-14 * p})rotate(${a - p * 118})` })
      parts.set('bottom', { transform: `rotate(${a})` })
      parts.set('slip', {
        transform: `translate(${clamp(b.x, 0, 278)} ${b.y - 14 - p * 62})scale(${clamp(p, 0, 1.3)})rotate(${(1 - p) * -40 - 3})`,
        opacity: s.mode === 'open' ? 1 : 0,
      })
    },
  )
  const angle = (p: { x: number; y: number }) => (Math.atan2(p.y - 172, p.x - 126) * 180) / Math.PI
  const turn = () => {
    if (s.crank.to > s.base + 300) return
    s.crank.to = s.base + 372
    impact.sound('clang', 0.3, 1.3)
    wake()
  }
  const crank = usePull(svg, {
    start(p) {
      s.grab = angle(p)
      s.held = true
    },
    move(p) {
      if (!s.held) return
      const a = angle(p)
      let d = a - s.grab
      if (d > 180) d -= 360
      if (d < -180) d += 360
      s.grab = a
      // It only goes round one way, like the real thing.
      s.crank.to = clamp(s.crank.to + (d > 0 ? d : d * 0.15), s.base, s.base + 372)
      wake()
    },
    end(_, how) {
      if (how === 'tap') return turn()
      if (!s.held) return
      s.held = false
      // Past halfway it finishes the turn by itself.
      s.crank.to = how === 'drop' && s.crank.to - s.base > 170 ? s.base + 372 : s.base
      wake()
    },
  })
  const last = useRef({ x: 0, y: 0 })
  const shake = usePull(svg, {
    start: (p) => (last.current = { x: p.x, y: p.y }),
    move(p) {
      const dx = p.x - last.current.x,
        dy = p.y - last.current.y
      last.current = { x: p.x, y: p.y }
      s.still = 0
      s.jolt.v += dx * 5
      for (const b of s.balls) {
        b.vx = clamp(b.vx + dx * 11, -700, 700)
        b.vy = clamp(b.vy + dy * 11, -700, 700)
      }
      wake()
    },
    end(_, how) {
      if (how !== 'tap') return
      s.still = 0
      s.jolt.v = 110
      for (const b of s.balls) {
        b.vx += (b.x - DOME.x) * 2.4
        b.vy -= 190
      }
      impact.sound('clang', 0.3, 1.6)
      wake()
    },
  })
  const shell = (n: number) => vars({ '--shell': SHELLS[n % SHELLS.length] })
  return (
    <div ref={host} className="mv-c mv-gear mv-capsule" data-mv-own>
      <svg ref={svg} viewBox="0 0 360 216">
        <defs>
          <radialGradient id={id + 'd'} cx=".4" cy=".3">
            <stop offset="0" stopColor="#fff" stopOpacity=".3" />
            <stop offset=".6" stopColor="#bfe6ff" stopOpacity=".04" />
            <stop offset="1" stopColor="#5fb4ef" stopOpacity=".42" />
          </radialGradient>
        </defs>
        <path className="mv-capsule-floor" d="M20 202H346" />
        {out === null && (
          <g className="mv-capsule-wait" transform="translate(268 182)">
            <circle r="17" />
            <text y="9" textAnchor="middle">
              ?
            </text>
            <path d="M-88-46Q-50-70-14-34M-14-34L-19-48M-14-34L-29-36" />
          </g>
        )}
        <g ref={parts.ref('machine')}>
          <g className="mv-capsule-glass" {...shake}>
            <circle className="mv-capsule-back" cx={DOME.x} cy={DOME.y} r={DOME.r} />
            {s.balls.map((b, i) => (
              <g key={i} ref={parts.ref('b' + i)} style={shell(b.n)} className="mv-capsule-ball">
                <circle r={R - 0.7} />
                <path d={`M${-R + 0.7} 0A${R - 0.7} ${R - 0.7} 0 0 1 ${R - 0.7} 0Z`} />
                <path className="mv-capsule-glint" d="M-7-4Q-5-8-1-9" />
              </g>
            ))}
            <circle className="mv-capsule-dome" cx={DOME.x} cy={DOME.y} r={DOME.r} fill={`url(#${id}d)`} />
            <path className="mv-capsule-shine" d="M72 74Q76 40 104 27M70 88V92" />
          </g>
          <path className="mv-capsule-cap" d="M98 18Q126 2 154 18L150 8Q126-6 102 8Z" />
          <path className="mv-capsule-body" d="M66 138H186L194 204H58Z" />
          <path className="mv-capsule-dark" d="M170 138H186L194 204H174Z" />
          <path className="mv-capsule-rim" d="M60 132H192V144H60Z" />
          <path className="mv-capsule-mouth" d="M140 180H176L180 204H140Z" />
          <circle className="mv-capsule-plate" cx="126" cy="172" r="25" />
          <g
            ref={parts.ref('crank')}
            role="button"
            tabIndex={0}
            aria-label={label}
            className="mv-capsule-crank"
            onKeyDown={pressKey(turn)}
            {...crank}
          >
            <circle className="mv-gear-reach" r="32" />
            <circle r="18" />
            <path d="M-26-7H26V7H-26Z" />
            <circle className="mv-capsule-pin" r="4" />
          </g>
        </g>
        <g
          ref={parts.ref('out')}
          opacity="0"
          style={shell(out ?? 0)}
          className="mv-capsule-ball mv-capsule-out"
        >
          <g ref={parts.ref('bottom')}>
            <path className="mv-capsule-half" d="M-17 0A17 17 0 0 0 17 0Z" />
          </g>
          <g ref={parts.ref('top')}>
            <path d="M-17 0A17 17 0 0 1 17 0Z" />
            <path className="mv-capsule-glint" d="M-10-5Q-7-11-1-12" />
          </g>
        </g>
        <g ref={parts.ref('slip')} opacity="0" className="mv-capsule-slip">
          <path d="M-66-19H66V-6Q58 0 66 6V19H-66V6Q-58 0-66-6Z" />
          <text y="7" textAnchor="middle">
            {prize ?? ''}
          </text>
        </g>
      </svg>
      <span className="mv-sr" role="status">
        {prize ? `You got ${prize}` : ''}
      </span>
    </div>
  )
}
