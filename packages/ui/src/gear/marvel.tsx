import { useEffect, useId, useRef } from 'react'
import { clamp, useControllable, type ControlProps } from '../controls/shared'
import { DT, mix, Spring, useImpact, useParts, usePull, useSim } from './engine'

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
