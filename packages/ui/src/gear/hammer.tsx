import { useRef, useState, type RefObject } from 'react'
import { clamp, type ControlProps } from '../controls/shared'
import { DT, pressKey, Spring, useImpact, useParts, usePull, useSim } from './engine'

const FLOOR = 166,
  /** How far it can be lifted, and from where the storm answers. */
  REACH = 58,
  STORM = 40

/** A bolt from one spot to another. It is a new one on every call. */
export const bolt = (x: number, y: number, x2: number, y2: number, wild = 9, steps = 6) => {
  let d = `M${x} ${y}`
  for (let i = 1; i < steps; i++) {
    const t = i / steps,
      off = (Math.random() - 0.5) * wild * 2
    d += `L${(x + (x2 - x) * t + off).toFixed(1)} ${(y + (y2 - y) * t + off * 0.4).toFixed(1)}`
  }
  return d + `L${x2} ${y2}`
}

type Stage = 'rest' | 'low' | 'ready' | 'done'

/** Slam to confirm. Lift the hammer until the storm fills it, then let go. */
export function StormHammer({
  options,
  label = 'Slam to confirm',
  doneLabel = 'Confirmed',
  liftLabel = 'Higher',
  readyLabel = 'Let go',
  onConfirm,
}: ControlProps & {
  label?: string
  doneLabel?: string
  /** Shown while it is not high enough. */
  liftLabel?: string
  /** Shown once it is charged. */
  readyLabel?: string
  onConfirm?: () => void
}) {
  const host = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement>(null)
  const parts = useParts(),
    impact = useImpact(options, host, svg)
  const [stage, setStage] = useState<Stage>('rest')
  const s = useRef({
    /** Height above the stone, upwards. */
    y: 0,
    v: 0,
    goal: 0,
    held: false,
    /** Seconds into the lift that a key press started, or 0. */
    auto: 0,
    x: new Spring(0, 190, 17),
    tilt: new Spring(0, 74, 5),
    jolt: new Spring(0, 620, 15),
    charge: 0,
    slam: false,
    crack: 0,
    split: false,
    hit: 1,
    zap: 0,
    stage: 'rest' as Stage,
  }).current
  const say = (next: Stage) => {
    if (s.stage === next) return
    s.stage = next
    setStage(next)
  }
  function release() {
    s.held = false
    s.auto = 0
    s.x.to = 0
    if (s.charge >= 1) {
      s.slam = true
      s.v = -420
      impact.sound('whoosh', 0.7, 0.8)
    } else say('rest')
  }
  function land() {
    const speed = -s.v
    s.y = 0
    s.v = speed > 130 ? speed * 0.2 : 0
    s.jolt.v = Math.min(520, speed * 0.42)
    if (!s.slam) {
      if (speed > 90) impact.sound('thud', clamp(speed / 700, 0.15, 0.7), 1.2)
      return
    }
    s.slam = false
    s.hit = 0
    s.split = true
    s.charge = 0
    say('done')
    impact.sound('boom', 1, 0.9)
    impact.hit(180, FLOOR, { finale: true, held: 900 })
    onConfirm?.()
  }
  const wake = useSim(
    options,
    () => {
      let busy = false
      const up = s.held || s.auto > 0
      if (up) {
        // It is heavy, so it trails the hand.
        busy = true
        s.v += ((s.goal - s.y) * 130 - s.v * 21) * DT
        s.y = Math.max(0, s.y + s.v * DT)
        if (s.y === 0) s.v = Math.max(0, s.v)
      } else if (s.y > 0 || s.v) {
        busy = true
        s.v -= 2700 * DT
        s.y += s.v * DT
        if (s.y <= 0) land()
      }
      const was = s.charge
      if (up && s.y > STORM) s.charge = Math.min(1, s.charge + DT / 0.7)
      else if (!s.slam && s.charge) {
        s.charge = Math.max(0, s.charge - DT / 0.5)
        busy = true
      }
      if (!was && s.charge) impact.sound('rise', 0.6, 0.7)
      if (was < 1 && s.charge >= 1) impact.sound('zap', 0.8)
      if (up && s.stage !== 'done') say(s.charge >= 1 ? 'ready' : 'low')
      if (s.auto) {
        s.auto += DT
        if (s.charge >= 1 && s.auto > 1.05) release()
      }
      s.zap -= DT
      const c = s.split ? 1 : 0
      if (s.crack !== c) {
        s.crack = c ? Math.min(1, s.crack + DT / 0.16) : Math.max(0, s.crack - DT / 0.3)
        busy = true
      }
      if (s.hit < 1) {
        s.hit = Math.min(1, s.hit + DT / 0.8)
        busy = true
      }
      // The head swings from the hand like a weight on a rope.
      s.tilt.v += s.x.v * DT * 2.4
      for (const p of [s.x, s.tilt, s.jolt]) busy = p.step() || busy
      return busy
    },
    () => {
      const c = s.charge,
        tremble = c >= 1 && s.y > 0 ? (Math.random() - 0.5) * 2 : 0
      parts.set('hammer', {
        transform: `translate(${180 + s.x.x + tremble} ${FLOOR - s.y + Math.max(0, s.jolt.x) * 0.5})rotate(${clamp(s.tilt.x, -34, 34)} 0 -102)scale(1.16)`,
      })
      parts.set('stone', { transform: `translate(0 ${s.jolt.x})` })
      parts.set('rune', { opacity: c })
      parts.set('storm', { opacity: 0.2 + c * 0.8, transform: `translate(0 ${(1 - c) * -7})` })
      parts.set('shade', { transform: `translate(180 ${FLOOR})scale(${1 - s.y / 150} 1)` })
      if (s.zap <= 0) {
        s.zap = 0.045
        const x = 180 + s.x.x,
          y = FLOOR - s.y - 24
        parts.set('bolt1', { d: c > 0.12 ? bolt(74, 22, x - 46, y) : '' })
        parts.set('bolt2', { d: c > 0.45 ? bolt(288, 22, x + 46, y) : '' })
      }
      for (const k of ['bolt1', 'bolt2']) parts.set(k, { opacity: c })
      const f = s.hit
      parts.set('strike', {
        d: f < 0.45 ? bolt(180, -20, 180, FLOOR - 112, 14, 5) : '',
        opacity: 1 - f * 2.2,
      })
      parts.set('flash', {
        transform: `translate(180 ${FLOOR})scale(${0.3 + Math.sqrt(f) * 1.5})`,
        opacity: f < 1 ? 1 - f ** 1.6 : 0,
      })
      parts.set('crack', { 'stroke-dashoffset': 1 - s.crack, opacity: s.crack ? 1 : 0 })
      // Chips of stone, thrown out and pulled back down.
      let chips = ''
      if (f < 1)
        for (let i = 0; i < 10; i++) {
          const side = i % 2 ? 1 : -1,
            t = f * 0.8,
            x = 180 + side * (48 + (40 + ((i * 83) % 190)) * t),
            y = FLOOR - (90 + ((i * 137) % 230)) * t + 420 * t * t,
            r = (7 - (i % 4) * 1.4) * (1 - f * 0.4)
          chips += `M${x - r} ${y}L${x} ${y - r} ${x + r} ${y + r * 0.4} ${x - r * 0.3} ${y + r}Z`
        }
      parts.set('chips', { d: chips })
    },
  )
  const pull = usePull(svg as RefObject<SVGSVGElement | null>, {
    start() {
      if (s.slam || s.auto) return
      s.held = true
      s.goal = 3
      s.split = false
      s.stage = 'rest'
      setStage('rest')
      wake()
    },
    move(p) {
      if (!s.held) return
      const up = p.y0 - p.y
      // The first bit of the pull goes into getting it off the stone.
      s.goal = clamp(up - 7, 0, REACH)
      s.x.to = clamp((p.x - p.x0) * 0.6, -70, 70) * clamp(s.goal / 20, 0, 1)
      wake()
    },
    end(_, how) {
      if (!s.held) return
      if (how === 'cancel') s.charge = 0
      // A tap only makes it hop, which shows that it lifts.
      if (how === 'tap') s.v = 150
      release()
      wake()
    },
  })
  const text = { rest: label, low: liftLabel, ready: readyLabel, done: doneLabel }[stage]
  return (
    <div ref={host} className="mv-c mv-gear mv-hammer" data-mv-own data-stage={stage}>
      <svg ref={svg} viewBox="0 0 360 216">
        <g ref={parts.ref('storm')} className="mv-hammer-storm">
          <path d="M22 26Q14 6 36 6 44-8 64-2 82-12 96 2 120-2 120 14 134 28 112 30H34Q24 31 22 26Z" />
          <path d="M240 26Q230 8 252 6 262-8 282-2 300-10 312 4 338 2 336 18 340 31 322 30H250Q242 31 240 26Z" />
        </g>
        <path ref={parts.ref('bolt1')} className="mv-hammer-bolt" />
        <path ref={parts.ref('bolt2')} className="mv-hammer-bolt" />
        <g ref={parts.ref('stone')}>
          <path className="mv-hammer-stone" d="M66 166H294L304 208H56Z" />
          <path className="mv-hammer-edge" d="M66 166H294L296 174H64Z" />
          <path
            ref={parts.ref('crack')}
            className="mv-hammer-crack"
            pathLength={1}
            opacity="0"
            d="M180 166L168 177 187 186 174 208M168 177L128 173 108 184 84 180M187 186L232 178 252 190 282 184"
          />
          <text x="180" y="199" textAnchor="middle">
            {text}
          </text>
        </g>
        <ellipse ref={parts.ref('shade')} className="mv-hammer-shade" rx="46" ry="5" />
        <path
          ref={parts.ref('flash')}
          className="mv-hammer-flash"
          opacity="0"
          d="M-120 0L-58-14-84-44-38-26-34-66-10-30 0-78 10-30 34-66 38-26 84-44 58-14 120 0Z"
        />
        <path ref={parts.ref('strike')} className="mv-hammer-bolt mv-hammer-strike" />
        <g
          ref={parts.ref('hammer')}
          role="button"
          tabIndex={0}
          aria-label={label}
          className="mv-hammer-grab"
          onKeyDown={pressKey(() => {
            if (s.auto || s.slam || s.held) return
            s.auto = DT
            s.goal = REACH
            s.split = false
            say('low')
            wake()
          })}
          {...pull}
        >
          <rect className="mv-gear-reach" x="-52" y="-108" width="104" height="112" rx="14" />
          <path className="mv-hammer-strap" d="M-3-90Q-22-104-9-108T5-92" />
          <path className="mv-hammer-grip" d="M-7-44V-88H7V-44Z" />
          <path className="mv-hammer-wrap" d="M-7-80L7-86M-7-71L7-77M-7-62L7-68M-7-53L7-59" />
          <path className="mv-hammer-gold" d="M-9-86H9L7-95H-7Z" />
          <path className="mv-hammer-head" d="M-35-46H35L43-38V-8L35 0H-35L-43-8V-38Z" />
          <path className="mv-hammer-dark" d="M35-46L43-38V-8L35 0 27-8V-38ZM-35 0L-27-8H27L35 0Z" />
          <path className="mv-hammer-lit" d="M-35-46H35L27-38H-27ZM-43-38L-35-46-27-38V-8L-35 0-43-8Z" />
          <path className="mv-hammer-gold" d="M-11-49H11V-42H-11Z" />
          <path className="mv-hammer-rune" d="M5-36L-10-20H-1L-5-9 10-25H1Z" />
          <path
            ref={parts.ref('rune')}
            className="mv-hammer-hot"
            opacity="0"
            d="M5-36L-10-20H-1L-5-9 10-25H1Z"
          />
        </g>
        <path ref={parts.ref('chips')} className="mv-hammer-chips" />
      </svg>
      <span className="mv-sr" role="status">
        {stage === 'done' ? doneLabel : ''}
      </span>
    </div>
  )
}
