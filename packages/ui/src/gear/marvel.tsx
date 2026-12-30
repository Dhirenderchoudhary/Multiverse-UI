import { useEffect, useId, useRef, useState } from 'react'
import { clamp, useControllable, vars, type ControlProps } from '../controls/shared'
import { DT, mix, pressKey, Spring, useImpact, useParts, usePull, useSim } from './engine'

const LEFT = 36,
  RIGHT = 324,
  LINE = 142,
  LEDGE = 13
type Spot = { x: number; y: number }

/** A swing from one spot to another on a line shot at the ledge above, as a function of 0 to 1. */
function swing(from: Spot, to: Spot) {
  const hook = { x: mix(from.x, to.x, 0.56), y: LEDGE }
  const polar = (p: Spot) =>
    [Math.atan2(p.x - hook.x, p.y - hook.y), Math.hypot(p.x - hook.x, p.y - hook.y)] as const
  const [a0, r0] = polar(from),
    [a1, r1] = polar(to)
  // The line pays out on the way down, which gives the swing its dip.
  const slack = Math.min(0.3, Math.abs(to.x - from.x) / 560)
  return {
    hook,
    at(t: number): Spot {
      const a = mix(a0, a1, (1 - Math.cos(Math.PI * t)) / 2),
        r = mix(r0, r1, t) * (1 + slack * Math.sin(Math.PI * t))
      return { x: hook.x + Math.sin(a) * r, y: hook.y + Math.cos(a) * r }
    },
  }
}

/**
 * A slider on a web. Drag it along like any other. Click the line and it swings there. Pull it
 * down and it is a slingshot: the dashes show where it will land.
 */
export function WebSling({
  options,
  label = 'Distance',
  min = 0,
  max = 100,
  value,
  defaultValue = 28,
  onChange,
}: ControlProps & {
  label?: string
  min?: number
  max?: number
  value?: number
  defaultValue?: number
  onChange?: (value: number) => void
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange)
  const id = 'mv' + useId().replace(/[^\w-]/g, '')
  const host = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement>(null),
    input = useRef<HTMLInputElement>(null)
  const parts = useParts(),
    impact = useImpact(options, host, svg)
  const xOf = (n: number) => mix(LEFT, RIGHT, (n - min) / (max - min || 1))
  const vOf = (x: number) => Math.round(mix(min, max, (clamp(x, LEFT, RIGHT) - LEFT) / (RIGHT - LEFT)))
  const s = useRef({
    mode: 'rest' as 'rest' | 'drag' | 'aim' | 'swing',
    x: new Spring(xOf(v), 520, 36),
    ball: { x: xOf(v), y: LINE + 9 },
    /** The line is bent at one place. It keeps ringing there after the ball has gone. */
    bend: { x: xOf(v), y: new Spring(9, 760, 9) },
    base: xOf(v),
    goal: xOf(v),
    path: swing({ x: 0, y: 0 }, { x: 1, y: 0 }),
    t: 0,
    span: 1,
    old: 1,
    speed: 0,
    tilt: 0,
    look: new Spring(0, 260, 22),
  }).current

  useEffect(() => {
    if (s.mode !== 'rest') return
    s.goal = xOf(v)
    s.x.to = s.goal
    wake()
  })
  function fly(to: number) {
    s.mode = 'swing'
    s.goal = clamp(to, LEFT, RIGHT)
    s.path = swing(s.ball, { x: s.goal, y: LINE + 6 })
    s.t = 0
    s.span = 0.4 + Math.abs(s.goal - s.ball.x) / 760
    s.old = 1
    s.bend.y.to = 0
    impact.sound('whoosh', 0.8, 1.15)
    wake()
  }
  const wake = useSim(
    options,
    () => {
      const was = { ...s.ball }
      let busy = false
      if (s.mode === 'swing') {
        busy = true
        // The line is shot first. The ball leaves once it has caught.
        s.t += DT / (s.t < 0 ? 0.08 : s.span)
        if (s.t >= 1) {
          s.mode = 'rest'
          s.ball = { x: s.goal, y: LINE + 6 }
          s.x.jump(s.goal)
          s.bend.x = s.goal
          s.bend.y.x = 6
          s.bend.y.v = 560
          s.bend.y.to = 9
          s.old = 0
          setV(vOf(s.goal))
          impact.sound('boing', 0.5, 1.3)
          impact.hit(s.goal, LINE + 6, { calm: true })
        } else s.ball = s.path.at(Math.max(0, s.t))
      }
      if (s.mode === 'rest' || s.mode === 'drag') {
        busy = s.x.step() || busy
        s.ball.x = s.bend.x = s.x.x
        s.bend.y.to = 9 + Math.min(10, Math.abs(s.x.v) / 60)
      }
      if (s.mode === 'aim') {
        s.bend.x = s.ball.x
        s.bend.y.jump(s.ball.y - LINE)
      } else busy = s.bend.y.step() || busy
      if (s.mode === 'rest' || s.mode === 'drag') s.ball.y = LINE + s.bend.y.x
      if (s.old < 1) {
        s.old = Math.min(1, s.old + DT / 0.42)
        busy = true
      }
      const dx = (s.ball.x - was.x) / DT,
        dy = (s.ball.y - was.y) / DT
      s.speed = mix(s.speed, s.mode === 'aim' ? 0 : Math.hypot(dx, dy), 0.06)
      if (s.speed > 40) s.tilt = Math.atan2(dy, dx)
      s.look.to = clamp((s.mode === 'aim' || s.mode === 'swing' ? s.goal - s.ball.x : s.x.v) / 26, -4, 4)
      return s.look.step() || busy || s.speed > 2
    },
    () => {
      const { ball, bend } = s,
        y = LINE + bend.y.x,
        lag = bend.y.v * 0.012
      const line = `M8 ${LINE - 6}Q${(8 + bend.x) / 2} ${(LINE + y) / 2 - 3 - lag} ${bend.x} ${y}Q${(352 + bend.x) / 2} ${(LINE + y) / 2 - 3 - lag} 352 ${LINE - 6}`
      for (const k of ['line', 'line2']) parts.set(k, { d: line })
      const stretch = Math.min(0.3, s.speed / 2600),
        a = (s.tilt * 180) / Math.PI
      parts.set('ball', {
        transform: `translate(${ball.x} ${ball.y})rotate(${a})scale(${1 + stretch} ${1 - stretch})rotate(${-a})`,
      })
      const pull = s.mode === 'aim' ? Math.min(1, Math.hypot(ball.x - s.base, ball.y - LINE) / 60) : 0
      parts.set('eyes', { transform: `translate(${s.look.x} ${-pull * 2})scale(1 ${1 - pull * 0.42})` })
      const flying = s.mode === 'swing',
        { hook } = s.path
      const caught = flying ? clamp(1 + s.t * 12, 0, 1) : 0
      const rope = flying
        ? `M${ball.x} ${ball.y}L${mix(ball.x, hook.x, caught)} ${mix(ball.y, hook.y, caught)}`
        : s.old < 1
          ? `M${hook.x} ${hook.y}q${14 * (1 - s.old)} ${30 * (1 - s.old)} 0 ${60 * (1 - s.old)}t${-9 * s.old} ${50 * (1 - s.old)}`
          : ''
      for (const k of ['rope', 'rope2']) parts.set(k, { d: rope, opacity: flying ? 1 : 1 - s.old })
      parts.set('splat', {
        transform: `translate(${hook.x} ${LEDGE})scale(${flying && s.t >= 0 ? 1 : Math.max(0, 1 - s.old)})`,
      })
      const aiming = s.mode === 'aim' && Math.abs(s.goal - s.base) > 6
      const preview = aiming ? swing(ball, { x: s.goal, y: LINE + 6 }) : null
      parts.set('arc', {
        d: preview
          ? 'M' +
            Array.from({ length: 23 }, (_, i) => preview.at(i / 22))
              .map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
              .join('L')
          : '',
      })
      parts.set('mark', { transform: `translate(${s.goal} ${LINE + 2})`, opacity: aiming || flying ? 1 : 0 })
      const read = s.mode === 'drag' ? s.x.to : s.goal
      parts.set('tag', {
        transform: `translate(${clamp(aiming || flying ? read : ball.x, 44, 316)} 199)`,
        'data-hot': String(aiming || flying),
      })
      parts.text('read', vOf(read))
    },
  )
  const pull = usePull(svg, {
    start(p) {
      input.current?.focus({ preventScroll: true })
      if (s.mode === 'swing') return
      s.base = s.ball.x
      s.goal = s.ball.x
      // The spot under the hand is where the line gives.
      if (Math.abs(p.x - s.ball.x) < 26) s.bend.y.v += 90
      wake()
    },
    move(p) {
      if (s.mode === 'swing') return
      const near = Math.abs(p.x0 - s.base) < 30
      if (near && (s.mode === 'aim' ? p.y - LINE > 16 : p.y - Math.max(LINE, p.y0) > 24)) {
        if (s.mode !== 'aim') {
          impact.sound('boing', 0.25, 0.7)
          s.base = s.ball.x
        }
        s.mode = 'aim'
        const dx = p.x - s.base,
          dy = p.y - LINE,
          far = Math.hypot(dx, dy),
          give = (58 * far) / (far + 34) / (far || 1)
        s.ball = { x: s.base + dx * give, y: LINE + dy * give }
        s.goal = clamp(s.base - (s.ball.x - s.base) * 7, LEFT, RIGHT)
      } else {
        if (s.mode === 'aim') s.x.jump(s.ball.x)
        s.mode = 'drag'
        s.x.to = clamp(p.x, LEFT, RIGHT)
        setV(vOf(s.x.to))
      }
      wake()
    },
    end(p, how) {
      if (s.mode === 'swing') return
      const aimed = s.mode === 'aim'
      if (aimed && how === 'drop' && Math.abs(s.goal - s.base) > 6) return fly(s.goal)
      if (how === 'tap' && Math.abs(p.x - s.ball.x) > 24) return fly(p.x)
      s.x.x = s.ball.x
      s.x.to = aimed ? s.base : s.x.to
      s.mode = 'rest'
      if (how === 'tap') s.bend.y.v = 320
      wake()
    },
  })
  return (
    <div ref={host} className="mv-c mv-gear mv-sling" data-mv-own>
      <input
        ref={input}
        className="mv-gear-input"
        type="range"
        aria-label={label}
        min={min}
        max={max}
        value={v}
        onChange={(e) => setV(+e.target.value)}
      />
      <svg ref={svg} viewBox="0 0 360 216" aria-hidden {...pull}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset=".35" stopColor="#fff" />
            <stop offset=".95" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id={id + 'm'}>
            <rect y="50" width="360" height="166" fill={`url(#${id})`} />
          </mask>
        </defs>
        <path
          className="mv-sling-city"
          mask={`url(#${id}m)`}
          d="M0 216V118h22V96h26v34h18V72h9V60h12v12h11v50h20V92h31v44h16V84l17-15 17 15v46h22V66h30v58h14V98h28v32h17V80h12v-9h15v9h23v136Z"
        />
        <path className="mv-sling-ledge" d="M-4-4H364V9H-4Z" />
        <path
          className="mv-sling-brick"
          d="M0 3H360M24-4v7M66-4v7M108-4v7M150-4v7M192-4v7M234-4v7M276-4v7M318-4v7M45 3v6M87 3v6M129 3v6M171 3v6M213 3v6M255 3v6M297 3v6M339 3v6"
        />
        <path
          className="mv-sling-corner"
          d="M8 136L-6 112M8 136L-6 136M8 136L-6 160M352 136L366 112M352 136L366 136M352 136L366 160M1 124Q-1 136 1 148M359 124Q361 136 359 148"
        />
        <path ref={parts.ref('line')} className="mv-sling-line" />
        <path ref={parts.ref('line2')} className="mv-sling-line mv-sling-silk" />
        <g ref={parts.ref('mark')} className="mv-sling-mark" opacity="0">
          <circle r="15" />
          <path d="M0-21V-10M0 10V21M-21 0H-10M10 0H21" />
        </g>
        <path ref={parts.ref('arc')} className="mv-sling-arc" />
        <path ref={parts.ref('rope')} className="mv-sling-line" />
        <path ref={parts.ref('rope2')} className="mv-sling-line mv-sling-silk" />
        <path
          ref={parts.ref('splat')}
          className="mv-sling-splat"
          transform="scale(0)"
          d="M0-9L3-3 10-5 5 1 11 6 4 5 2 12-2 5-9 8-5 2-12-1-4-3Z"
        />
        <g ref={parts.ref('tag')} className="mv-sling-tag">
          <path d="M-25-13L24-15 26 12-23 14Z" />
          <text ref={parts.ref('read')} y="8" textAnchor="middle">
            {v}
          </text>
        </g>
        <g ref={parts.ref('ball')} className="mv-sling-ball">
          <circle r="19" />
          <path
            className="mv-sling-net"
            d="M0-19V19M-19 0H19M-13-13L13 13M13-13L-13 13M-7 0Q-5-5 0-7 5-5 7 0 5 5 0 7-5 5-7 0M-13 0Q-10-10 0-13 10-10 13 0 10 10 0 13-10 10-13 0"
          />
          <path className="mv-sling-shine" d="M-13-8Q-9-15-1-16" />
          <g ref={parts.ref('eyes')}>
            <path
              className="mv-sling-eye"
              d="M-2.5 3Q-3-7-13-7-14 4-6 6-3 6-2.5 3ZM2.5 3Q3-7 13-7 14 4 6 6 3 6 2.5 3Z"
            />
          </g>
        </g>
      </svg>
    </div>
  )
}

export interface Stone {
  id: string
  label: string
  color: string
}
const STONES: Stone[] = [
  { id: 'power', label: 'Power', color: '#a53cff' },
  { id: 'space', label: 'Space', color: '#1f8bff' },
  { id: 'reality', label: 'Reality', color: '#ff2f3f' },
  { id: 'soul', label: 'Soul', color: '#ff8a1c' },
  { id: 'time', label: 'Time', color: '#1fc75a' },
  { id: 'mind', label: 'Mind', color: '#ffd51e' },
]
const SOCKETS = [
  [131, 84, 1],
  [163, 76, 1],
  [196, 76, 1],
  [228, 84, 1],
  [103, 132, 1],
  [180, 128, 1.5],
] as const
const TRAY = [
  [36, 46],
  [36, 108],
  [36, 170],
  [324, 46],
  [324, 108],
  [324, 170],
] as const

/** Picks up to six things. Click a stone or drag it into the glove. A full glove can snap. */
export function StoneGauntlet({
  options,
  label = 'Stones',
  stones = STONES,
  value,
  defaultValue = [],
  snapLabel = 'Snap',
  onChange,
  onSnap,
}: ControlProps & {
  label?: string
  stones?: Stone[]
  value?: string[]
  defaultValue?: string[]
  snapLabel?: string
  onChange?: (ids: string[]) => void
  onSnap?: (ids: string[]) => void
}) {
  const six = stones.slice(0, 6)
  const [set, setSet] = useControllable(value, defaultValue, onChange)
  const full = six.every((g) => set.includes(g.id))
  const [snapped, say] = useState(false)
  const id = 'mv' + useId().replace(/[^\w-]/g, '')
  const host = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement>(null)
  const parts = useParts(),
    impact = useImpact(options, host, svg)
  const s = useRef({
    gems: six.map((g, i) => {
      const inside = set.includes(g.id),
        [x, y] = inside ? SOCKETS[i]! : TRAY[i]!
      return {
        x: new Spring(x, 210, 19),
        y: new Spring(y, 210, 19),
        size: new Spring(inside ? SOCKETS[i]![2] : 1.25, 300, 20),
        inside,
        flying: false,
        held: false,
      }
    }),
    jolt: new Spring(0, 520, 13),
    lean: new Spring(0, 300, 12),
    glow: new Spring(set.length / 6, 90, 16),
    fist: new Spring(0, 900, 34),
    flash: 1,
    snap: 0,
  }).current
  const now = useRef(set)
  now.current = set

  const wake = useSim(
    options,
    () => {
      let busy = false
      s.gems.forEach((g, i) => {
        for (const p of [g.x, g.y, g.size]) busy = p.step() || busy
        if (g.flying && g.inside && Math.hypot(g.x.x - g.x.to, g.y.x - g.y.to) < 5) {
          g.flying = false
          g.x.v *= 0.1
          g.y.v *= 0.1
          s.jolt.v += 130
          s.lean.v += (g.x.to - 180) * 1.1
          s.glow.to = now.current.length / 6
          impact.sound('clang', 0.5, 1 + i * 0.09)
          impact.hit(g.x.to, g.y.to, { calm: true })
        }
      })
      for (const p of [s.jolt, s.lean, s.glow, s.fist]) busy = p.step() || busy
      if (s.snap > 0) {
        busy = true
        const was = s.snap
        s.snap += DT
        // Squeeze, hold for a breath, then let everything go at once.
        if (was < 0.26 && s.snap >= 0.26) {
          s.flash = 0
          s.fist.to = 0
          s.jolt.v = -420
          impact.sound('snap', 1, 0.9)
          impact.hit(180, 104, { finale: true, held: 600 })
          onSnap?.(now.current)
          say(true)
        }
        if (was < 0.75 && s.snap >= 0.75) {
          s.snap = 0
          setSet([])
        }
      }
      if (s.flash < 1) {
        s.flash = Math.min(1, s.flash + DT / 0.6)
        busy = true
      }
      return busy
    },
    () => {
      s.gems.forEach((g, i) =>
        parts.set('gem' + i, {
          transform: `translate(${g.x.x} ${g.y.x + (g.inside && !g.flying ? s.jolt.x : 0)})rotate(${clamp(g.x.v / 14, -40, 40)})scale(${g.size.x})`,
        }),
      )
      parts.set('glove', { transform: `translate(0 ${s.jolt.x})rotate(${s.lean.x} 180 214)` })
      parts.set('fingers', { transform: `translate(0 ${s.fist.x * 13})` })
      parts.set('thumb', { transform: `rotate(${-s.fist.x * 5} 126 160)` })
      parts.set('glow', { opacity: clamp(s.glow.x + s.fist.x * 0.4, 0, 1) })
      parts.set('flash', {
        transform: `translate(180 104)rotate(${s.flash * 26})scale(${0.2 + Math.sqrt(s.flash) * 3.4})`,
        opacity: s.flash < 1 ? 1 - s.flash ** 2 : 0,
      })
    },
  )
  useEffect(() => {
    s.gems.forEach((g, i) => {
      const inside = set.includes(six[i]!.id),
        [x, y] = inside ? SOCKETS[i]! : TRAY[i]!
      if (inside !== g.inside) {
        g.flying = true
        // Thrown up and over, so it lands from above.
        if (!g.held) g.y.v = inside ? -330 : -160
      }
      g.inside = inside
      if (g.held) return
      g.x.to = x
      g.y.to = y
      g.size.to = inside ? SOCKETS[i]![2] : 1.25
    })
    if (set.length / 6 < s.glow.to) s.glow.to = set.length / 6
    wake()
  })
  const toggle = (i: number, on = !set.includes(six[i]!.id)) => {
    if (s.snap) return
    say(false)
    const gem = six[i]!.id
    if (on !== set.includes(gem)) setSet(on ? [...set, gem] : set.filter((x) => x !== gem))
  }
  const grabbed = useRef(0)
  const pull = usePull(svg, {
    start(p) {
      let near = Infinity
      s.gems.forEach((g, i) => {
        const d = Math.hypot(g.x.x - p.x, g.y.x - p.y)
        if (d < near) {
          near = d
          grabbed.current = i
        }
      })
      s.gems[grabbed.current]!.size.to = 1.6
      wake()
    },
    move(p) {
      const g = s.gems[grabbed.current]!
      if (s.snap) return
      g.held = true
      g.x.to = p.x
      g.y.to = p.y
      wake()
    },
    end(p, how) {
      const i = grabbed.current,
        g = s.gems[i]!
      g.held = false
      const inside = g.inside,
        over = Math.hypot(p.x - 176, p.y - 116) < 92
      const on = how === 'tap' ? !inside : how === 'drop' ? over : inside
      if (on && inside) g.flying = true
      const [x, y] = on ? SOCKETS[i]! : TRAY[i]!
      g.x.to = x
      g.y.to = y
      g.size.to = on ? SOCKETS[i]![2] : 1.25
      toggle(i, on)
      wake()
    },
  })
  const veins =
    'M131 88V104Q134 118 160 124M163 82V106L172 114M196 82V106L188 114M228 88V104Q226 118 200 124M106 136Q130 150 160 136M180 150V206M160 142L142 206M200 142L218 206'
  return (
    <div ref={host} className="mv-c mv-gear mv-gauntlet" data-mv-own data-full={full || undefined}>
      <svg ref={svg} viewBox="0 0 360 216" role="group" aria-label={label}>
        <defs>
          <linearGradient id={id + 'g'} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff1a8" />
            <stop offset=".35" stopColor="#ffc93c" />
            <stop offset="1" stopColor="#d07a0c" />
          </linearGradient>
          <radialGradient id={id + 'a'}>
            <stop offset="0" stopColor="#fff6c8" stopOpacity=".95" />
            <stop offset=".5" stopColor="#ffb61e" stopOpacity=".5" />
            <stop offset="1" stopColor="#ff8a1c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path
          className="mv-gauntlet-shelf"
          d="M10 66H62M10 128H62M10 190H62M298 66H350M298 128H350M298 190H350"
        />
        <g ref={parts.ref('glow')} opacity="0">
          <circle className="mv-gauntlet-aura" cx="180" cy="112" r="128" fill={`url(#${id}a)`} />
        </g>
        <g ref={parts.ref('glove')} className="mv-gauntlet-glove" fill={`url(#${id}g)`}>
          <path d="M132 168H228L244 224H116Z" />
          <path className="mv-gauntlet-shade" d="M206 168H228L244 224H214Z" />
          <path className="mv-gauntlet-trim" d="M128 182H232M122 204H238" />
          <g ref={parts.ref('fingers')}>
            {[115, 147, 180, 212].map((x, i) => (
              <g key={x} transform={`translate(${x} ${[34, 22, 22, 34][i]})`}>
                <path d="M4 56V12Q4 0 16 0T29 12V56Z" />
                <path className="mv-gauntlet-shade" d="M21 1Q29 3 29 12V56H21Z" />
                <path className="mv-gauntlet-cut" d="M4 20Q16 26 29 20M4 25Q16 31 29 25" />
                <path className="mv-gauntlet-lit" d="M9 15V10Q9 6 13 5" />
              </g>
            ))}
          </g>
          <path d="M116 88Q148 72 180 72T244 88L236 150Q232 172 180 174T124 150Z" />
          <path
            className="mv-gauntlet-shade"
            d="M222 79Q234 82 244 88L236 150Q233 166 204 172 222 130 222 79Z"
          />
          <path className="mv-gauntlet-lit" d="M124 96Q148 84 172 82" />
          <g ref={parts.ref('thumb')}>
            <path d="M130 112Q104 98 90 116 78 136 92 156 108 172 132 162Z" />
            <path className="mv-gauntlet-cut" d="M112 107Q122 134 114 165" />
            <circle className="mv-gauntlet-socket" cx="103" cy="132" r="12" />
          </g>
          <path className="mv-gauntlet-cut" d="M150 110Q180 98 210 110L216 144Q180 162 144 144Z" />
          {SOCKETS.map(([x, y, r], i) =>
            i === 4 ? null : <circle key={i} className="mv-gauntlet-socket" cx={x} cy={y} r={12 * r} />,
          )}
          <path className="mv-gauntlet-veins" d={veins} style={vars({ '--n': set.length / 6 })} />
        </g>
        {six.map((gem, i) => {
          const inside = set.includes(gem.id)
          return (
            <g key={gem.id}>
              {!inside && (
                <text
                  className="mv-gauntlet-name"
                  x={TRAY[i]![0]}
                  y={TRAY[i]![1] + 33}
                  textAnchor="middle"
                  aria-hidden
                >
                  {gem.label}
                </text>
              )}
              <g
                ref={parts.ref('gem' + i)}
                className="mv-gauntlet-gem"
                role="checkbox"
                tabIndex={0}
                aria-checked={inside}
                aria-label={gem.label}
                style={vars({ '--gem': gem.color })}
                onKeyDown={pressKey(() => toggle(i))}
                {...pull}
              >
                <circle className="mv-gear-reach" r="21" />
                <path className="mv-gem" d="M0-11L8-7 11 1 6 9-3 11-10 5-10-4Z" />
                <path className="mv-gem-dark" d="M11 1L6 9-3 11 0 4 5 0Z" />
                <path className="mv-gem-lit" d="M0-11L-10-4-5-2 1-5 8-7Z" />
                <path className="mv-gem-cut" d="M1-5L5 0 0 4-6 3-5-2Z" />
              </g>
            </g>
          )
        })}
        <path
          ref={parts.ref('flash')}
          className="mv-gauntlet-flash"
          opacity="0"
          d="M0-40L6-14 24-34 14-10 44-14 18 0 42 16 14 10 22 36 5 14 0 42-6 14-24 34-13 9-44 14-18 0-42-14-14-9-22-36-5-14Z"
        />
      </svg>
      <button
        type="button"
        className="mv-gauntlet-snap"
        disabled={!full}
        onClick={() => {
          if (s.snap) return
          s.snap = DT
          s.fist.to = 1
          impact.sound('rise', 0.7, 1.4)
          wake()
        }}
      >
        {full ? snapLabel : `${set.length} of ${six.length}`}
      </button>
      <span className="mv-sr" role="status">
        {snapped ? 'Snapped' : ''}
      </span>
    </div>
  )
}
