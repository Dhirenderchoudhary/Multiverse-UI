import { useId, useRef, useState } from 'react'
import { clamp, useControllable, type ControlProps } from '../controls/shared'
import { DT, pressKey, Spring, useImpact, useParts, usePull, useSim } from './engine'

const LIMIT = 9000
const COMMON =
  /password|passwort|qwerty|asdf|letmein|welcome|admin|iloveyou|dragon|monkey|goku|naruto|abc123|1234/gi
const VERDICTS = ['No signal', 'Weak', 'Okay', 'Strong', 'Off the scale'] as const

/**
 * A rough guess at how hard a password is to crack, as a number up to about 20,000. Repeats, runs
 * such as "abc" and well-known words count for little. Under 8 characters it never leaves "Weak".
 */
export function powerLevel(password: string) {
  if (!password) return 0
  const pool =
    (/[a-z]/.test(password) ? 26 : 0) +
    (/[A-Z]/.test(password) ? 26 : 0) +
    (/\d/.test(password) ? 10 : 0) +
    (/[^a-zA-Z\d]/.test(password) ? 33 : 0)
  let size = 0
  for (let i = 0; i < password.length; i++) {
    const step = Math.abs(password.charCodeAt(i) - password.charCodeAt(i - 1))
    size += step <= 1 ? 0.25 : 1
  }
  for (const word of password.match(COMMON) ?? []) size -= word.length * 0.6
  const bits = Math.max(1, size) * Math.log2(pool)
  const level = Math.round(LIMIT * (bits / 78) ** 2.2)
  return clamp(level, 5, password.length < 8 ? 1400 : 19999)
}
/** 0 to 4, the same scale as the password input. */
const rank = (level: number) => (level >= LIMIT ? 4 : level >= 4000 ? 3 : level >= 1500 ? 2 : level ? 1 : 0)

/** A password field read by a scouter. Press its dial to show the password. */
export function Scouter({
  options,
  label = 'Password',
  value,
  defaultValue = '',
  onChange,
  onStrength,
}: ControlProps & {
  label?: string
  value?: string
  defaultValue?: string
  onChange?: (password: string) => void
  /** Gets 0 to 4 each time it changes. */
  onStrength?: (strength: number) => void
}) {
  const id = 'mv' + useId().replace(/[^\w-]/g, '')
  const host = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement>(null),
    field = useRef<HTMLInputElement>(null)
  const parts = useParts(),
    impact = useImpact(options, host, svg)
  const [v, setV] = useControllable(value, defaultValue, onChange)
  const [shown, setShown] = useState(false)
  const level = powerLevel(v),
    strength = rank(level)
  const s = useRef({
    read: level,
    goal: level,
    /** Seconds since the reading passed the limit. */
    over: 0,
    broken: 0,
    burst: 1,
    tilt: new Spring(0, 130, 5),
    press: new Spring(0, 600, 22),
    size: new Spring(clamp(level / LIMIT, 0, 1.2), 160, 11),
    beep: 0,
  }).current
  const wake = useSim(
    options,
    () => {
      let busy = false
      if (s.read !== s.goal) {
        busy = true
        s.read += (s.goal - s.read) * 7 * DT
        if (Math.abs(s.goal - s.read) < 2) s.read = s.goal
        s.beep -= DT
        if (s.beep <= 0 && s.goal > s.read) {
          s.beep = 0.085
          impact.sound('snap', 0.13, 1.4 + s.read / 9000)
        }
      }
      s.size.to = clamp(s.read / LIMIT, 0, 1.15)
      if (s.goal >= LIMIT && !s.broken) {
        busy = true
        if (s.read >= LIMIT) {
          if (!s.over) impact.sound('rise', 0.8, 1.3)
          s.over += DT
          s.tilt.v += (Math.random() - 0.5) * 34 * s.over
          if (s.over > 0.55) {
            s.broken = 1
            s.burst = 0
            s.tilt.v = -150
            impact.sound('boom', 0.8, 1.3)
            impact.hit(226, 78, { held: 420 })
          }
        }
      }
      if (s.goal < LIMIT) {
        s.over = 0
        if (s.broken) {
          s.broken = Math.max(0, s.broken - DT / 0.4)
          busy = true
        }
      }
      if (s.burst < 1) {
        s.burst = Math.min(1, s.burst + DT / 0.9)
        busy = true
      }
      for (const p of [s.tilt, s.press, s.size]) busy = p.step() || busy
      return busy
    },
    () => {
      parts.set('set', { transform: `rotate(${clamp(s.tilt.x, -14, 14)} 44 84)` })
      parts.set('dial', { transform: `translate(${s.press.x} 0)` })
      parts.text('read', Math.round(s.read).toLocaleString('en-US'))
      const p = s.size.x
      parts.set('aura', { transform: `scale(${0.25 + p * 0.5} ${0.1 + p})`, opacity: clamp(p * 1.6, 0, 1) })
      parts.set('hair', { transform: `translate(0 -68)scale(${0.86 + p * 0.3} ${0.42 + p * 0.85})` })
      parts.set('gold', { opacity: clamp(p * 2.2 - 1.1, 0, 1) })
      for (let i = 0; i < 12; i++) parts.set('bar' + i, { opacity: p * 12 > i + 0.4 ? 1 : 0.2 })
      parts.set('alarm', { opacity: s.over && !s.broken ? 0.5 * Math.abs(Math.sin(s.over * 26)) : 0 })
      parts.set('crack', { opacity: s.broken })
      const f = s.burst
      let glass = ''
      if (f < 1)
        for (let i = 0; i < 12; i++) {
          const a = i * 2.4,
            t = f * 0.9,
            x = 226 + Math.cos(a) * (30 + 150 * t),
            y = 78 + Math.sin(a) * (20 + 110 * t) + 190 * t * t,
            r = 4 + ((i * 5) % 7),
            b = a + f * 7
          glass += `M${x + Math.cos(b) * r} ${y + Math.sin(b) * r}L${x + Math.cos(b + 2) * r} ${y + Math.sin(b + 2) * r} ${x + Math.cos(b + 3.7) * r * 0.7} ${y + Math.sin(b + 3.7) * r * 0.7}Z`
        }
      parts.set('glass', { d: glass, opacity: 1 - f ** 2 })
    },
  )
  // A new value, typed or set from outside.
  const seen = useRef(level)
  if (seen.current !== level) {
    seen.current = level
    s.goal = level
    queueMicrotask(wake)
  }
  const type = (next: string) => {
    const to = rank(powerLevel(next))
    if (to !== strength) onStrength?.(to)
    setV(next)
  }
  const press = () => {
    s.press.v = 90
    setShown(!shown)
    impact.sound('clang', 0.35, 1.8)
    wake()
  }
  const lens = usePull(svg, {
    move(p) {
      s.tilt.to = clamp((p.y - p.y0) * 0.22, -13, 13)
      wake()
    },
    end(_, how) {
      s.tilt.to = 0
      wake()
      if (how === 'tap') field.current?.focus()
    },
  })
  const glassShape = 'M98 20H322Q346 20 340 44L324 118Q320 136 302 136H114Q98 136 98 120Z'
  return (
    <div ref={host} className="mv-c mv-gear mv-scouter" data-mv-own data-strength={strength}>
      <svg ref={svg} viewBox="0 0 360 150">
        <defs>
          <clipPath id={id + 'c'}>
            <path d={glassShape} />
          </clipPath>
          <linearGradient id={id + 's'} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".5" />
            <stop offset=".3" stopColor="#fff" stopOpacity=".05" />
            <stop offset=".62" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" stopOpacity=".2" />
          </linearGradient>
        </defs>
        <g ref={parts.ref('set')}>
          <path className="mv-scouter-arm" d="M62 46H104V68H62Z" />
          <g className="mv-scouter-lens" {...lens}>
            <path className="mv-scouter-glass" d={glassShape} />
            <g clipPath={`url(#${id}c)`} aria-hidden>
              <path
                className="mv-scouter-grid"
                d="M98 49H350M98 78H350M98 107H350M156 14V140M214 14V140M272 14V140"
              />
              <g transform="translate(288 136)">
                <g ref={parts.ref('aura')}>
                  <path
                    className="mv-scouter-aura"
                    d="M-46 6Q-60-34-42-60L-38-48Q-36-84-18-100L-15-86Q-8-112 4-122L8-94Q22-104 26-92L25-80Q44-70 42-46L48-54Q60-26 46 6Z"
                  />
                </g>
                <path
                  className="mv-scouter-skin"
                  d="M-16-57L-27-37-21-23-13-29-15-37-9-46ZM16-57L27-37 21-23 13-29 15-37 9-46Z"
                />
                <path className="mv-scouter-suit" d="M-17-58Q0-64 17-58L12-28 17 2H4L0-18-4 2H-17L-12-28Z" />
                <path className="mv-scouter-belt" d="M-12-33H12V-27H-12Z" />
                <circle className="mv-scouter-skin" cy="-68" r="11" />
                <g ref={parts.ref('hair')}>
                  <path
                    className="mv-scouter-hair"
                    d="M-13 4L-23-7-13-9-17-23-4-15 1-30 7-15 19-22 14-9 24-6 13 4Q0-9-13 4Z"
                  />
                  <path
                    ref={parts.ref('gold')}
                    className="mv-scouter-gold"
                    opacity="0"
                    d="M-13 4L-23-7-13-9-17-23-4-15 1-30 7-15 19-22 14-9 24-6 13 4Q0-9-13 4Z"
                  />
                </g>
              </g>
              <path
                className="mv-scouter-aim"
                d="M250 40V30H262M316 30H328V40M246 118V128H258M304 128H316V118"
              />
              {Array.from({ length: 12 }, (_, i) => (
                <path
                  key={i}
                  ref={parts.ref('bar' + i)}
                  className="mv-scouter-bar"
                  d={`M${113 + i * 8.6} 116v8`}
                />
              ))}
              <text ref={parts.ref('read')} className="mv-scouter-read" x="112" y="84" />
              <text className="mv-scouter-say" x="113" y="105">
                {VERDICTS[strength]}
              </text>
              <text className="mv-scouter-unit" x="113" y="41">
                Power level
              </text>
              <rect
                ref={parts.ref('alarm')}
                className="mv-scouter-alarm"
                x="90"
                y="10"
                width="260"
                height="130"
                opacity="0"
              />
            </g>
            <path
              ref={parts.ref('crack')}
              className="mv-scouter-crack"
              opacity="0"
              d="M226 78L204 58 176 54 156 34M226 78L240 48 236 20M226 78L262 66 300 74 340 58M226 78L250 104 252 136M226 78L196 96 184 124 160 136M204 58L196 96M240 48L262 66 250 104"
            />
            <path className="mv-scouter-shine" d={glassShape} fill={`url(#${id}s)`} />
          </g>
          <path
            className="mv-scouter-ear"
            d="M16 58Q16 38 36 38H54Q72 38 72 58V110Q72 130 54 130H36Q16 130 16 110Z"
          />
          <path className="mv-scouter-vent" d="M30 50H58M30 118H58" />
          <g
            ref={parts.ref('dial')}
            role="button"
            tabIndex={0}
            aria-label="Show password"
            aria-pressed={shown}
            aria-controls={id}
            className="mv-scouter-dial"
            onClick={press}
            onKeyDown={pressKey(press)}
          >
            <circle className="mv-gear-reach" cx="44" cy="84" r="25" />
            <circle className="mv-scouter-knob" cx="44" cy="84" r="17" />
            <path className="mv-scouter-eye" d="M33 84Q44 74 55 84 44 94 33 84Z" />
            <circle className="mv-scouter-pupil" cx="44" cy="84" r="3.4" />
            {!shown && <path className="mv-scouter-shut" d="M35 93L53 75" />}
          </g>
        </g>
        <path ref={parts.ref('glass')} className="mv-scouter-shard" />
      </svg>
      <label htmlFor={id}>{label}</label>
      <input
        ref={field}
        id={id}
        type={shown ? 'text' : 'password'}
        value={v}
        autoComplete="new-password"
        spellCheck={false}
        placeholder="Type one to scan it"
        aria-describedby={id + 'v'}
        onChange={(e) => type(e.target.value)}
      />
      <span className="mv-sr" id={id + 'v'} role="status">
        {v ? `Strength: ${VERDICTS[strength]}` : ''}
      </span>
    </div>
  )
}
