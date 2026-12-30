import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { clamp, useControllable, vars, type ControlProps } from '../controls/shared'
import { DT, mix, pressKey, Spring, useImpact, useParts, usePull, useSim } from './engine'

const LAMP = { x: 92, y: 172 }
/** How an old arc lamp catches: a spark, a stumble, then full light. */
const STRIKE = [0.75, 0.1, 0.9, 0.25, 0.05, 0.7, 1]

/** A switch for the searchlight on the roof. Once it is lit, drag anywhere to aim it. */
export function SignalLight({
  options,
  label = 'Signal',
  checked,
  defaultChecked = false,
  emblem,
  onCheckedChange,
}: ControlProps & {
  label?: string
  checked?: boolean
  defaultChecked?: boolean
  /** Drawn in the light, around 0 0 and about 60 wide. */
  emblem?: ReactNode
  onCheckedChange?: (checked: boolean) => void
}) {
  const [on, setOn] = useControllable(checked, defaultChecked, onCheckedChange)
  const id = 'mv' + useId().replace(/[^\w-]/g, '')
  const host = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement>(null)
  const parts = useParts(),
    impact = useImpact(options, host, svg)
  const s = useRef({
    x: new Spring(236, 46, 6.5),
    y: new Spring(58, 46, 6.5),
    kick: new Spring(0, 420, 15),
    light: on ? 1 : 0,
    t: on ? 1 : 0,
    on,
  }).current
  const wake = useSim(
    options,
    () => {
      let busy = s.x.step()
      busy = s.y.step() || busy
      busy = s.kick.step() || busy
      if (s.on && s.t < 1) {
        const was = Math.floor(s.t * 6)
        s.t = Math.min(1, s.t + DT / 0.62)
        const n = Math.floor(s.t * 6)
        if (n !== was && STRIKE[n]! > 0.6 && s.t < 1) impact.sound('zap', 0.22, 1.5 + n * 0.1)
        s.light = mix(s.light, STRIKE[n]!, 0.09)
        if (s.t === 1) {
          impact.sound('thud', 0.8)
          impact.hit(s.x.x, s.y.x, { calm: true })
        }
        return true
      }
      const goal = s.on ? 1 : 0
      s.light += (goal - s.light) * (s.on ? 0.05 : 0.018)
      if (Math.abs(goal - s.light) > 0.004) return true
      s.light = goal
      return busy
    },
    () => {
      const { x, y } = s,
        dx = x.x - LAMP.x,
        dy = y.x - LAMP.y,
        far = Math.hypot(dx, dy),
        a = Math.atan2(dy, dx),
        nx = -Math.sin(a),
        ny = Math.cos(a)
      // The further it reaches, the larger and flatter the patch on the clouds.
      const r = 26 + far * 0.07,
        long = r * (1.16 + Math.abs(Math.cos(a)) * 0.3)
      const face = [LAMP.x + Math.cos(a) * 25, LAMP.y + Math.sin(a) * 25] as const
      const beam = `M${face[0] + nx * 15} ${face[1] + ny * 15}L${x.x + nx * r} ${y.x + ny * r}L${x.x - nx * r} ${y.x - ny * r}L${face[0] - nx * 15} ${face[1] - ny * 15}Z`
      parts.set('beam', { d: beam, opacity: s.light * 0.85 })
      parts.set('cut', { d: beam })
      parts.set('ray', { x1: face[0], y1: face[1], x2: x.x, y2: x.x === face[0] ? y.x + 0.1 : y.x })
      const lean = (a * 180) / Math.PI + 90,
        disc = `translate(${x.x} ${y.x})rotate(${lean * 0.35})scale(${long / 30} ${r / 32})`
      for (const k of ['disc', 'patch']) parts.set(k, { transform: disc })
      parts.set('patch', { opacity: s.light })
      parts.set('lit', { opacity: s.light })
      parts.set('rain', { opacity: s.light * 0.9 })
      parts.set('head', {
        transform: `translate(${LAMP.x} ${LAMP.y})rotate(${(a * 180) / Math.PI})translate(${-s.kick.x} 0)`,
      })
      parts.set('lens', { opacity: 0.12 + s.light * 0.88 })
      parts.set('halo', { transform: `translate(${face[0]} ${face[1]})`, opacity: s.light * 0.8 })
      parts.set('roof', { opacity: s.light * 0.55 })
    },
  )
  useEffect(() => {
    if (on === s.on) return
    s.on = on
    s.t = 0
    s.kick.v = on ? 90 : 40
    impact.sound('clang', 0.45, on ? 0.8 : 0.6)
    wake()
  })
  const aim = (x: number, y: number) => {
    s.x.to = clamp(x, 64, 296)
    s.y.to = clamp(y, 40, 100)
    wake()
  }
  const pull = usePull(svg, {
    move: (p) => aim(p.x, p.y),
    end(p, how) {
      if (how !== 'tap') return
      // Pressing the sky while the lamp is lit points it there. Anywhere else is the switch.
      if (on && p.y < 116 && Math.hypot(p.x - s.x.to, p.y - s.y.to) > 34) aim(p.x, p.y)
      else setOn(!on)
    },
  })
  const clouds = (
    <>
      <ellipse cx="58" cy="34" rx="70" ry="17" />
      <ellipse cx="128" cy="52" rx="64" ry="15" />
      <ellipse cx="214" cy="30" rx="82" ry="19" />
      <ellipse cx="296" cy="56" rx="74" ry="18" />
      <ellipse cx="206" cy="74" rx="68" ry="13" />
      <ellipse cx="338" cy="28" rx="50" ry="15" />
      <ellipse cx="96" cy="84" rx="52" ry="9" />
      <ellipse cx="300" cy="90" rx="48" ry="9" />
    </>
  )
  return (
    <div ref={host} className="mv-c mv-gear mv-signal" data-mv-own data-on={on || undefined}>
      <svg
        ref={svg}
        viewBox="0 0 360 216"
        role="switch"
        tabIndex={0}
        aria-checked={on}
        aria-label={label}
        onKeyDown={(e) => {
          pressKey(() => setOn(!on))(e)
          const d = { ArrowLeft: [-22, 0], ArrowRight: [22, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key]
          if (!d) return
          e.preventDefault()
          aim(s.x.to + d[0]!, s.y.to + d[1]!)
        }}
        {...pull}
      >
        <defs>
          <linearGradient id={id + 's'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#070b18" />
            <stop offset=".6" stopColor="#13213f" />
            <stop offset="1" stopColor="#28406b" />
          </linearGradient>
          <linearGradient id={id + 'b'} gradientUnits="userSpaceOnUse" ref={parts.ref('ray')}>
            <stop offset="0" stopColor="#fffbe0" stopOpacity=".95" />
            <stop offset=".3" stopColor="#ffeeb0" stopOpacity=".5" />
            <stop offset="1" stopColor="#ffe9a0" stopOpacity=".2" />
          </linearGradient>
          <radialGradient id={id + 'h'}>
            <stop offset="0" stopColor="#fffce8" />
            <stop offset=".3" stopColor="#ffeeb0" stopOpacity=".7" />
            <stop offset="1" stopColor="#ffe9a0" stopOpacity="0" />
          </radialGradient>
          <filter id={id + 'f'} x="-20%" y="-40%" width="140%" height="180%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
          <filter id={id + 'e'} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation=".7" />
          </filter>
          <clipPath id={id + 'd'}>
            <circle ref={parts.ref('disc')} r="32" />
          </clipPath>
          <clipPath id={id + 'c'}>
            <path ref={parts.ref('cut')} />
          </clipPath>
          <clipPath id={id + 'w'}>
            <rect width="360" height="216" rx="10" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${id}w)`}>
          <rect width="360" height="216" fill={`url(#${id}s)`} />
          <g className="mv-signal-cloud" filter={`url(#${id}f)`}>
            {clouds}
          </g>
          <path
            className="mv-signal-far"
            d="M0 216V142h18v-16h14v22h16v-34h7v-9h6v9h9v40h20v-26h22v30h15v-48l11-10 11 10v44h20v-22h26v26h14v-58h6v-12h4v12h7v60h20v-34h24v28h16v-46h22v40h18v-20h34V216Z"
          />
          <path ref={parts.ref('beam')} fill={`url(#${id}b)`} opacity="0" />
          <g ref={parts.ref('lit')} opacity="0" clipPath={`url(#${id}d)`}>
            <rect width="360" height="150" fill="#ffe9a6" />
            <g className="mv-signal-lit" filter={`url(#${id}f)`}>
              {clouds}
            </g>
          </g>
          <g ref={parts.ref('patch')} opacity="0">
            <circle className="mv-signal-rim" r="31" filter={`url(#${id}e)`} />
            <g className="mv-signal-mark" filter={`url(#${id}e)`}>
              {emblem ?? (
                <path d="M0-6L2-6 4-13 7-7Q10-6 11-10 21-12 27-3 19-3 17 4 11 1 8 6 3 5 0 13-3 5-8 6-11 1-17 4-19-3-27-3-21-12-11-10-10-6-7-7L-4-13-2-6Z" />
              )}
            </g>
          </g>
          <g className="mv-signal-rain" style={vars({ opacity: 0.22 })}>
            <path d="M12-60l-6 26M58-20l-7 30M99-80l-6 24M141-34l-7 30M187-70l-6 26M226-16l-7 28M268-62l-6 26M311-30l-7 30M349-76l-6 24M35 40l-7 28M80 78l-6 24M122 34l-7 30M164 92l-6 24M208 46l-7 30M247 84l-6 26M290 38l-7 28M332 88l-6 26M20 130l-7 30M66 150l-6 26M145 142l-7 28M230 150l-6 26M275 132l-7 30M340 146l-6 26" />
          </g>
          <g clipPath={`url(#${id}c)`}>
            <g ref={parts.ref('rain')} opacity="0">
              <g className="mv-signal-rain mv-signal-bright">
                <path d="M99-80l-6 24M141-34l-7 30M187-70l-6 26M226-16l-7 28M268-62l-6 26M311-30l-7 30M80 78l-6 24M122 34l-7 30M164 92l-6 24M208 46l-7 30M247 84l-6 26M290 38l-7 28M145 142l-7 28M175 10l-6 26M195 120l-6 26M110 110l-6 26M255 14l-6 26M150 66l-6 24" />
              </g>
            </g>
          </g>
          <path
            className="mv-signal-near"
            d="M0 216V196H40V188H152V200H196V176H206V168H238V186H262V200H286V160H296V150H322V166H332V192H360V216Z"
          />
          <path
            className="mv-signal-windows"
            d="M212 176h5v5h-5zM224 176h5v5h-5zM212 188h5v5h-5zM301 160h5v5h-5zM311 160h5v5h-5zM301 174h5v5h-5zM311 188h5v5h-5zM224 200h5v5h-5zM338 200h5v5h-5zM270 206h5v5h-5z"
          />
          <path ref={parts.ref('roof')} className="mv-signal-roof" opacity="0" d="M40 188H152" />
          <g className="mv-signal-stand">
            <path d="M68 188L80 172H104L116 188Z" />
            <path d="M60 184H124V192H60Z" />
          </g>
          <g ref={parts.ref('head')} className="mv-signal-head">
            <path d="M-23-10Q-27 0-23 10L-6 19H20V-19H-6Z" />
            <path className="mv-signal-fins" d="M-16-13V13M-9-17V17" />
            <rect x="18" y="-21" width="8" height="42" rx="2.5" />
            <ellipse className="mv-signal-dark" cx="26" rx="4.5" ry="17" />
            <ellipse ref={parts.ref('lens')} className="mv-signal-lens" cx="26" rx="4.5" ry="17" />
            <circle className="mv-signal-bolt" r="4.5" />
          </g>
          <circle ref={parts.ref('halo')} r="46" fill={`url(#${id}h)`} opacity="0" />
        </g>
        <rect className="mv-gear-frame" x="1.5" y="1.5" width="357" height="213" rx="9" />
      </svg>
    </div>
  )
}

const MARKS = 40
/** The middle of the door. */
const HUB = { x: 138, y: 108 }
const wrap = (n: number) => ((Math.round(n) % MARKS) + MARKS) % MARKS

/** A combination lock. Turn to each number and let go. The dial has weight and clicks as it runs. */
export function VaultDial({
  options,
  label = 'Vault dial',
  code = [24, 8, 31],
  showCode = true,
  onUnlock,
}: ControlProps & {
  label?: string
  /** Numbers from 0 to 39, in order. */
  code?: number[]
  /** Pins a note with the code to the door. */
  showCode?: boolean
  onUnlock?: () => void
}) {
  const id = 'mv' + useId().replace(/[^\w-]/g, '')
  const host = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement>(null)
  const parts = useParts(),
    impact = useImpact(options, host, svg)
  const [got, setGot] = useState(0)
  const [n, setN] = useState(0)
  const open = got >= code.length
  const s = useRef({
    /** Counted in marks, and it never wraps. */
    at: 0,
    v: 0,
    held: false,
    grab: 0,
    last: 0,
    goal: null as number | null,
    tick: new Spring(0, 1100, 26),
    near: new Spring(0, 200, 24),
    bolts: code.map(() => new Spring(0, 260, 15)),
    door: new Spring(0, 26, 6.4),
    wheel: new Spring(0, 30, 9),
    jolt: new Spring(0, 700, 18),
    got: 0,
    wait: 0,
  }).current
  function settle() {
    const here = wrap(s.at)
    setN(here)
    if (s.got >= code.length || here !== wrap(code[s.got]!)) return
    s.bolts[s.got]!.to = 1
    s.got += 1
    s.jolt.v = 170
    setGot(s.got)
    impact.sound('thud', 0.9, 1.1)
    if (s.got === code.length) {
      s.wait = 0.45
      s.wheel.to += 540
      impact.sound('clang', 0.8, 0.7)
    } else impact.hit(HUB.x, HUB.y, { calm: true })
  }
  const wake = useSim(
    options,
    () => {
      let busy = false
      if (!s.held) {
        // A notch under every number pulls the dial into place once it is slow enough.
        if (s.goal !== null) {
          s.v += ((s.goal - s.at) * 240 - s.v * 26) * DT
          if (Math.abs(s.goal - s.at) < 0.004 && Math.abs(s.v) < 0.05) {
            s.at = s.goal
            s.v = 0
            s.goal = null
            settle()
          } else busy = true
        } else if (s.v) {
          s.v -= s.v * 2.3 * DT
          if (Math.abs(s.v) < 5) s.goal = Math.round(s.at + s.v * 0.12)
          busy = true
        }
        s.at += s.v * DT
      }
      const mark = Math.round(s.at)
      if (mark !== s.last) {
        s.tick.v = 150 * Math.sign(mark - s.last)
        s.last = mark
        impact.sound('snap', 0.16, 1.7)
      }
      if (s.wait > 0) {
        busy = true
        s.wait -= DT
        if (s.wait <= 0) {
          s.door.to = 1
          impact.sound('rise', 0.6, 0.6)
          impact.hit(HUB.x, HUB.y, { held: 500 })
          onUnlock?.()
        }
      }
      const want = code[s.got]
      const off = want === undefined ? 20 : Math.abs(((s.at - want + MARKS * 100.5) % MARKS) - MARKS / 2)
      s.near.to = want === undefined ? 0 : clamp(1 - off / 5, 0, 1)
      for (const p of [s.tick, s.near, s.door, s.wheel, s.jolt, ...s.bolts]) busy = p.step() || busy
      return busy
    },
    () => {
      parts.set('dial', { transform: `translate(${HUB.x} ${HUB.y})rotate(${-s.at * 9})` })
      parts.set('grip', { transform: `translate(${HUB.x} ${HUB.y})rotate(${-s.at * 9 + s.wheel.x})` })
      parts.set('flick', { transform: `translate(${HUB.x} 17)rotate(${-s.tick.x * 9})` })
      parts.set('lamp', { opacity: s.near.x })
      s.bolts.forEach((b, i) => parts.set('bolt' + i, { transform: `translate(${mix(0, -30, b.x)} 0)` }))
      // The door turns on its left edge. Seen from the front that is a squeeze and a lean.
      const d = clamp(s.door.x, 0, 1.1)
      parts.set('door', {
        transform: `translate(${s.jolt.x * 0.5} 0)matrix(${1 - d * 0.82} ${d * 0.09} 0 1 0 ${-d * 3})`,
      })
      parts.set('inside', { opacity: clamp(d * 3, 0, 1) })
      parts.set('shine', { opacity: clamp(d * 1.2, 0, 1) })
    },
  )
  const angle = (p: { x: number; y: number }) => Math.atan2(p.y - HUB.y, p.x - HUB.x)
  const turn = (by: number) => {
    if (open) return
    s.goal = (s.goal ?? Math.round(s.at)) + by
    wake()
  }
  const relock = () => {
    s.got = 0
    s.door.to = 0
    s.wheel.to = 0
    s.bolts.forEach((b) => (b.to = 0))
    impact.sound('thud', 0.8, 0.8)
    setGot(0)
    wake()
  }
  const pull = usePull(svg, {
    start(p) {
      if (open) return
      s.held = true
      s.goal = null
      s.v = 0
      s.grab = angle(p)
    },
    move(p) {
      if (open || Math.hypot(p.x - HUB.x, p.y - HUB.y) < 12) return
      const a = angle(p)
      let d = a - s.grab
      if (d > Math.PI) d -= Math.PI * 2
      if (d < -Math.PI) d += Math.PI * 2
      s.grab = a
      const by = (-d * MARKS) / (Math.PI * 2),
        now = performance.now()
      s.v = mix(s.v, (by * 1000) / Math.max(6, now - moved.current), 0.4)
      moved.current = now
      s.at += by
      wake()
    },
    end() {
      if (open) return relock()
      s.held = false
      // A hand that has stopped puts the dial down. A moving one lets it run.
      if (performance.now() - moved.current > 70) s.v = 0
      s.v = clamp(s.v, -90, 90)
      if (Math.abs(s.v) < 5) s.goal = Math.round(s.at)
      wake()
    },
  })
  const moved = useRef(0)
  return (
    <div ref={host} className="mv-c mv-gear mv-vault" data-mv-own data-open={open || undefined}>
      <svg ref={svg} viewBox="0 0 360 216">
        <defs>
          <linearGradient id={id + 'p'} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8b9ab3" />
            <stop offset=".5" stopColor="#5a6880" />
            <stop offset="1" stopColor="#333e52" />
          </linearGradient>
          <linearGradient id={id + 'r'} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f3f7ff" />
            <stop offset=".3" stopColor="#9aa8bf" />
            <stop offset=".5" stopColor="#e6ecf7" />
            <stop offset=".75" stopColor="#6b7890" />
            <stop offset="1" stopColor="#b9c4d8" />
          </linearGradient>
          <radialGradient id={id + 'k'}>
            <stop offset="0" stopColor="#3a4558" />
            <stop offset="1" stopColor="#10151f" />
          </radialGradient>
          <radialGradient id={id + 'o'} cx=".5" cy=".7">
            <stop offset="0" stopColor="#fff3b8" />
            <stop offset=".45" stopColor="#ffc42e" />
            <stop offset="1" stopColor="#7a3f04" />
          </radialGradient>
        </defs>
        <rect className="mv-vault-wall" width="360" height="216" rx="10" />
        <g ref={parts.ref('inside')} opacity="0">
          <rect x="12" y="10" width="252" height="196" rx="8" fill={`url(#${id}o)`} />
          <path className="mv-vault-shelf" d="M12 98H264M12 172H264" />
          <path
            className="mv-vault-gold"
            d="M70 172l7-15h30l7 15zM118 172l7-15h30l7 15zM166 172l7-15h30l7 15zM94 157l7-15h30l7 15zM142 157l7-15h30l7 15zM118 142l7-15h30l7 15z"
          />
          <path
            className="mv-vault-gold"
            d="M150 98l5-11h24l5 11zM188 98l5-11h24l5 11zM169 87l5-11h24l5 11z"
          />
          <g ref={parts.ref('shine')} className="mv-vault-shine" opacity="0">
            <path d="M138 34l3 11 11 3-11 3-3 11-3-11-11-3 11-3zM214 118l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM92 120l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" />
          </g>
        </g>
        <g transform="translate(12 10)">
          <g ref={parts.ref('door')}>
            <g transform="translate(-12 -10)">
              <rect
                className="mv-vault-door"
                x="12"
                y="10"
                width="252"
                height="196"
                rx="8"
                fill={`url(#${id}p)`}
              />
              <path className="mv-vault-groove" d="M22 20H254V196H22Z" />
              {[28, 248].map((x) =>
                [26, 108, 190].map((y) => (
                  <circle key={x + '-' + y} className="mv-vault-rivet" cx={x} cy={y} r="4" />
                )),
              )}
              <circle className="mv-vault-seat" cx={HUB.x} cy={HUB.y} r="88" />
              <g
                role="slider"
                tabIndex={0}
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={MARKS - 1}
                aria-valuenow={n}
                aria-valuetext={open ? 'Open' : `${n}, ${got} of ${code.length} found`}
                className="mv-vault-turn"
                onKeyDown={(e) => {
                  const by = {
                    ArrowRight: 1,
                    ArrowUp: 1,
                    ArrowLeft: -1,
                    ArrowDown: -1,
                    PageUp: 5,
                    PageDown: -5,
                  }[e.key]
                  if (by) {
                    e.preventDefault()
                    turn(by)
                  }
                  if (open) pressKey(relock)(e)
                }}
                {...pull}
              >
                <circle cx={HUB.x} cy={HUB.y} r="82" fill={`url(#${id}r)`} className="mv-vault-rim" />
                <g ref={parts.ref('dial')}>
                  <circle r="74" fill={`url(#${id}k)`} className="mv-vault-face" />
                  {Array.from({ length: MARKS }, (_, i) => (
                    <path
                      key={i}
                      className="mv-vault-tick"
                      data-big={i % 5 === 0 || undefined}
                      transform={`rotate(${i * 9})`}
                      d={i % 5 ? 'M0-72V-65' : 'M0-72V-60'}
                    />
                  ))}
                  {Array.from({ length: 8 }, (_, i) => (
                    <text
                      key={i}
                      transform={`rotate(${i * 45})translate(0 -46)`}
                      textAnchor="middle"
                      className="mv-vault-num"
                    >
                      {i * 5}
                    </text>
                  ))}
                </g>
                <g ref={parts.ref('grip')}>
                  <path
                    className="mv-vault-grip"
                    fill={`url(#${id}r)`}
                    d="M-7-34H7L9-15Q15-12 17-7L33 11 26 23 8 16Q0 19-8 16L-26 23-33 11-17-7Q-15-12-9-15Z"
                  />
                  <circle className="mv-vault-hub" r="11" />
                </g>
              </g>
              <g ref={parts.ref('flick')}>
                <path className="mv-vault-pin" d="M-8-4H8L0 20Z" />
                <path ref={parts.ref('lamp')} className="mv-vault-hot" d="M-8-4H8L0 20Z" opacity="0" />
              </g>
            </g>
          </g>
        </g>
        {code.map((_, i) => (
          <g key={i} transform={`translate(0 ${150 + i * 21 - (code.length - 3) * 8})`}>
            <rect className="mv-vault-slot" x="266" y="-7" width="82" height="14" rx="4" />
            <g ref={parts.ref('bolt' + i)}>
              <rect
                className="mv-vault-bolt"
                data-on={i < got || undefined}
                x="290"
                y="-5"
                width="56"
                height="10"
                rx="3"
              />
            </g>
          </g>
        ))}
        {showCode && (
          <g className="mv-vault-note" transform="translate(308 70)rotate(5)">
            <path d="M-34-48H34V38L20 50H-34Z" />
            <path className="mv-vault-fold" d="M34 38L20 50 22 36Z" />
            <path className="mv-vault-tape" d="M-14-56H14V-41H-14Z" />
            {code.slice(0, 4).map((c, i) => (
              <g key={i} data-done={i < got || undefined} data-next={i === got || undefined}>
                <text x="0" y={-17 + i * 25} textAnchor="middle">
                  {c}
                </text>
                {i < got && (
                  <path className="mv-vault-strike" d={`M-19 ${-24 + i * 25}L19 ${-28 + i * 25}`} />
                )}
              </g>
            ))}
          </g>
        )}
      </svg>
      <span className="mv-sr" role="status">
        {open ? 'Vault open' : got ? `${got} of ${code.length} found` : ''}
      </span>
    </div>
  )
}
