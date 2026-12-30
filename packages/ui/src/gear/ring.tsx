import { useId, useRef, useState } from 'react'
import { clamp, useControllable, type ControlProps } from '../controls/shared'
import { DT, mix, pressKey, Spring, useImpact, useParts, usePull, useSim } from './engine'
import { bolt } from './hammer'

const HOME = { x: 74, y: 150 },
  LAMP = { x: 294, y: 146 },
  NEAR = 46
/** Drawn around 0 0, about 68 across. */
const SHAPES: Record<string, string> = {
  Shield: 'M0-34Q16-22 29-24 32 14 0 35-32 14-29-24-16-22 0-34ZM0-24V25M-22-2H22',
  Jet: 'M0-35Q6-26 6-12L33 9V17L6 9 5 23 14 31V35L0 31-14 35V31L-5 23-6 9-33 17V9L-6-12Q-6-26 0-35Z',
  Anvil: 'M-34-18H24L36-11Q30 3 13 5L11 14H25V25H-21V14H-9L-12 4Q-30 2-34-18ZM-34-9H20',
  Key: 'M-20-15A15 15 0 1 0-20 15 15 15 0 0 0-6 5H12V15H20V5H26V12H34V-5H-6A15 15 0 0 0-20-15ZM-21-5A5 5 0 1 1-21 5 5 5 0 1 1-21-5Z',
}
const SPOTS = [
  [118, 62],
  [204, 74],
  [160, 48],
] as const
const LIFE = 3.6

/** Charges like a battery. Hold the ring to the lantern, then click the sky to spend one charge. */
export function PowerRing({
  options,
  label = 'Charge the ring',
  uses = 4,
  value,
  defaultValue = 0,
  constructs = Object.keys(SHAPES),
  onChange,
  onUse,
}: ControlProps & {
  label?: string
  /** Charges in a full ring. */
  uses?: number
  /** Charges left. */
  value?: number
  defaultValue?: number
  /** What it makes, in turn. Any of Shield, Jet, Anvil and Key. */
  constructs?: string[]
  onChange?: (left: number) => void
  onUse?: (construct: string) => void
}) {
  const id = 'mv' + useId().replace(/[^\w-]/g, '')
  const host = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement>(null)
  const parts = useParts(),
    impact = useImpact(options, host, svg)
  const [left, setLeft] = useControllable(value, defaultValue, onChange)
  const [made, setMade] = useState('')
  const s = useRef({
    x: new Spring(HOME.x, 210, 23),
    y: new Spring(HOME.y, 210, 23),
    held: false,
    docked: false,
    dx: 0,
    dy: 0,
    charge: left / uses,
    flow: 0,
    zap: 0,
    kick: new Spring(0, 420, 15),
    shake: new Spring(0, 900, 13),
    glow: new Spring(0, 90, 14),
    slots: SPOTS.map(() => ({ x: 0, y: 0, t: LIFE, name: '' })),
    turn: 0,
    count: 0,
    left,
  }).current
  // Charges set from outside.
  if (s.left !== left) {
    s.left = left
    s.charge = left / uses
  }
  const store = (n: number) => {
    if (n === s.left) return
    s.left = n
    setLeft(n)
  }
  const dock = () => {
    s.docked = true
    s.x.to = LAMP.x
    s.y.to = LAMP.y
    wake()
  }
  const wake = useSim(
    options,
    () => {
      let busy = false
      const close = Math.hypot(s.x.x - LAMP.x, s.y.x - LAMP.y) < NEAR
      const filling = close && (s.held || s.docked) && s.charge < 1
      if (filling) {
        busy = true
        if (!s.flow) impact.sound('beam', 0.5, 0.8)
        const was = Math.floor(s.charge * uses + 1e-6)
        s.charge = Math.min(1, s.charge + DT / 1.15)
        const now = Math.floor(s.charge * uses + 1e-6)
        if (now > was) {
          impact.sound('snap', 0.6, 1 + now * 0.14)
          store(now)
        }
        if (s.charge >= 1) {
          impact.sound('sparkle', 0.9)
          impact.hit(LAMP.x, LAMP.y, { calm: true })
          s.glow.v = 9
        }
      }
      if (s.docked && s.charge >= 1) {
        s.docked = false
        s.x.to = HOME.x
        s.y.to = HOME.y
      }
      // Taken away early, it keeps whole charges only.
      if (!filling && s.flow) s.charge = s.left / uses
      s.flow = filling ? s.flow + DT : 0
      s.glow.to = filling ? 1 : 0
      s.zap -= DT
      for (const c of s.slots)
        if (c.t < LIFE) {
          const was = c.t
          c.t += DT
          busy = true
          if (was < 0.55 && c.t >= 0.55) impact.sound('pop', 0.7, 0.8)
        }
      for (const p of [s.x, s.y, s.kick, s.shake, s.glow]) busy = p.step() || busy
      return busy
    },
    () => {
      const x = s.x.x + s.shake.x,
        y = s.y.x + s.kick.x
      parts.set('ring', {
        transform: `translate(${x} ${y})rotate(${clamp(s.x.v * 0.035, -24, 24) + s.shake.x * 2})scale(1.16)`,
      })
      for (let i = 0; i < uses; i++) parts.set('pip' + i, { opacity: clamp(s.charge * uses - i, 0, 1) ** 3 })
      parts.set('stone', { opacity: 0.25 + s.charge * 0.75 })
      parts.set('halo', { opacity: s.charge * 0.55 + s.glow.x * 0.3 })
      const g = s.glow.x
      parts.set('core', { transform: `translate(${LAMP.x} ${LAMP.y})scale(${0.8 + g * 0.3})` })
      parts.set('light', { opacity: clamp(0.4 + g * 0.6, 0, 1) })
      if (s.zap <= 0) {
        s.zap = 0.05
        for (const [k, dy] of [
          ['arc1', -16],
          ['arc2', 14],
        ] as const)
          parts.set(k, {
            d: s.flow ? bolt(LAMP.x + dy * 0.6, LAMP.y + dy * 1.6, x, y - 14, 7, 5) : '',
          })
      }
      s.slots.forEach((c, i) => {
        const t = c.t,
          on = t < LIFE,
          gone = clamp((t - LIFE + 0.5) / 0.5, 0, 1),
          drawn = clamp((t - 0.08) / 0.5, 0, 1)
        parts.set('made' + i, {
          transform: `translate(${c.x} ${c.y + Math.sin(t * 2.4) * 3})scale(${mix(0.55, 1, drawn) + gone * 0.35})`,
          opacity: on ? 1 - gone : 0,
        })
        parts.set('path' + i, { d: SHAPES[c.name] ?? '', 'stroke-dashoffset': 1 - drawn })
        parts.set('fill' + i, { d: SHAPES[c.name] ?? '', opacity: clamp((t - 0.5) / 0.2, 0, 1) * 0.42 })
        const w = 32 * drawn
        parts.set('beam' + i, {
          d: on ? `M${x} ${y - 16}L${c.x - w} ${c.y + w * 0.4} ${c.x + w} ${c.y - w * 0.3}Z` : '',
          opacity: clamp(1 - (t - 0.45) / 0.4, 0, 1) * 0.6,
        })
      })
    },
  )
  const make = (x: number, y: number) => {
    if (s.left < 1) {
      s.shake.v = 210
      impact.sound('snap', 0.5, 0.6)
      wake()
      return
    }
    const name = constructs[s.count++ % constructs.length] ?? 'Shield'
    s.slots[s.turn++ % s.slots.length] = { x: clamp(x, 42, 238), y: clamp(y, 42, 92), t: 0, name }
    s.charge = (s.left - 1) / uses
    store(s.left - 1)
    s.kick.v = 190
    setMade(name)
    impact.sound('beam', 0.8, 1.2)
    onUse?.(name)
    wake()
  }
  const sky = usePull(svg, { move() {}, end: (p, how) => how === 'tap' && make(p.x, p.y) })
  const lamp = usePull(svg, { move() {}, end: (_, how) => how === 'tap' && dock() })
  const ring = usePull(svg, {
    start(p) {
      s.held = true
      s.docked = false
      s.dx = p.x - s.x.x
      s.dy = p.y - s.y.x
    },
    move(p) {
      if (!s.held) return
      const x = p.x - s.dx,
        y = p.y - s.dy,
        // The lantern pulls it in over the last bit.
        close = clamp(1.5 - Math.hypot(x - LAMP.x, y - LAMP.y) / NEAR, 0, 0.8)
      s.x.to = mix(clamp(x, 24, 336), LAMP.x, close)
      s.y.to = mix(clamp(y, 34, 186), LAMP.y, close)
      wake()
    },
    end(_, how) {
      if (!s.held) return
      s.held = false
      const close = Math.hypot(s.x.to - LAMP.x, s.y.to - LAMP.y) < NEAR
      if (how !== 'cancel' && s.charge < 1 && (how === 'tap' || close)) return dock()
      s.x.to = HOME.x
      s.y.to = HOME.y
      wake()
    },
  })
  return (
    <div ref={host} className="mv-c mv-gear mv-ring-gear" data-mv-own data-left={left}>
      <svg ref={svg} viewBox="0 0 360 216">
        <defs>
          <radialGradient id={id + 'g'}>
            <stop offset="0" stopColor="#fff" />
            <stop offset=".3" className="mv-lamp-stop" stopOpacity=".9" />
            <stop offset="1" className="mv-lamp-stop" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={id + 'b'} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".35" className="mv-lamp-stop" />
            <stop offset="1" stopColor="#04140d" />
          </linearGradient>
        </defs>
        <g
          role="button"
          tabIndex={0}
          aria-label="Make a construct"
          aria-disabled={left < 1}
          className="mv-lamp-sky"
          onKeyDown={pressKey(() => {
            const [x, y] = SPOTS[s.turn % SPOTS.length]!
            make(x, y)
          })}
          {...sky}
        >
          <rect className="mv-lamp-night" width="360" height="216" />
          <path
            className="mv-lamp-stars"
            d="M30 34h2M62 72h2M96 24h3M140 88h2M168 20h2M196 104h2M224 34h3M250 82h2M276 26h2M334 52h3M338 104h2M22 104h2M118 118h2M322 20h2"
          />
          <circle className="mv-lamp-moon" cx="318" cy="-6" r="42" />
          <path className="mv-lamp-far" d="M0 176Q60 150 128 168T262 160 360 170V216H0Z" />
          <path className="mv-lamp-near" d="M0 196Q40 184 84 188T190 200 294 192 360 196V216H0Z" />
          <rect className="mv-gear-reach" x="2" y="2" width="356" height="212" rx="9" />
        </g>
        <text className="mv-lamp-hint" x="188" y="186" textAnchor="middle" aria-hidden>
          {left ? 'Click the sky' : 'Charge it first'}
        </text>
        {s.slots.map((_, i) => (
          <g key={i} className="mv-lamp-made">
            <path ref={parts.ref('beam' + i)} className="mv-lamp-beam" />
            <g ref={parts.ref('made' + i)} opacity="0">
              <path ref={parts.ref('fill' + i)} fillRule="evenodd" className="mv-lamp-body" />
              <path ref={parts.ref('path' + i)} className="mv-lamp-line" pathLength={1} />
            </g>
          </g>
        ))}
        <g className="mv-lamp" {...lamp}>
          <circle ref={parts.ref('light')} cx={LAMP.x} cy={LAMP.y} r="62" fill={`url(#${id}g)`} />
          <path className="mv-lamp-bail" d="M274 108Q272 72 294 72T314 108" />
          <path className="mv-lamp-iron" d="M278 104L284 92H304L310 104Z" />
          <path className="mv-lamp-glass" d="M274 112H314Q330 146 314 180H274Q258 146 274 112Z" />
          <circle ref={parts.ref('core')} r="22" fill={`url(#${id}g)`} />
          <path className="mv-lamp-rib" d="M284 112Q274 146 284 180M304 112Q314 146 304 180" />
          <path className="mv-lamp-iron" d="M270 102H318V113H270ZM268 178H320L328 196H260Z" />
        </g>
        <path ref={parts.ref('arc1')} className="mv-lamp-arc" />
        <path ref={parts.ref('arc2')} className="mv-lamp-arc" />
        <path className="mv-lamp-rock" d="M34 196L44 180 60 176H90L106 181 114 196Z" />
        <g
          ref={parts.ref('ring')}
          role="button"
          tabIndex={0}
          aria-label={label}
          className="mv-lamp-ring"
          onKeyDown={pressKey(dock)}
          {...ring}
        >
          <circle ref={parts.ref('halo')} cy="-12" r="40" fill={`url(#${id}g)`} opacity="0" />
          <rect className="mv-gear-reach" x="-29" y="-36" width="58" height="66" rx="16" />
          <circle className="mv-lamp-band-edge" cy="6" r="18" />
          <circle className="mv-lamp-band" cy="6" r="18" stroke={`url(#${id}b)`} />
          {Array.from({ length: uses }, (_, i) => (
            <circle
              key={i}
              ref={parts.ref('pip' + i)}
              className="mv-lamp-pip"
              r="2.7"
              cx={Math.sin(((i - (uses - 1) / 2) * -Math.PI) / (uses + 1)) * 18}
              cy={6 + Math.cos(((i - (uses - 1) / 2) * -Math.PI) / (uses + 1)) * 18}
            />
          ))}
          <path className="mv-lamp-plate" d="M-17-14L-9-28H9L17-14 9 0H-9Z" />
          <path ref={parts.ref('stone')} className="mv-lamp-stone" d="M-11-14L-6-23H6L11-14 6-5H-6Z" />
          <path className="mv-lamp-facet" d="M-6-23L0-14 6-23M-11-14H11M-6-5L0-14 6-5" />
        </g>
        <rect className="mv-gear-frame" x="1.5" y="1.5" width="357" height="213" rx="9" />
      </svg>
      <span className="mv-sr" role="status">
        {`${left} of ${uses} charges left${made && `. ${made} made`}`}
      </span>
    </div>
  )
}
