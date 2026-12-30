import { useEffect, useId, useRef, useState } from 'react'
import { clamp, useControllable, vars, type ControlProps } from '../controls/shared'
import { GEMS } from '../gems'
import { DT, pressKey, Spring, useImpact, useParts, usePull, useSim } from './engine'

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
type XY = readonly [number, number]

/** Four fingers from the little one to the index, then the thumb. Lengths are base, middle and tip. */
const FINGERS = [
  { x: 131, y: 114, a: -14, w: 23, l: [27, 17, 17], socket: 0 },
  { x: 159, y: 104, a: -5, w: 25, l: [33, 21, 19], socket: 1 },
  { x: 188, y: 100, a: 3, w: 26, l: [36, 23, 20], socket: 2 },
  { x: 217, y: 106, a: 11, w: 25, l: [33, 21, 19], socket: 3 },
  { x: 220, y: 178, a: 42, w: 32, l: [52, 17, 19], socket: 4 },
] as const
const THUMB = FINGERS[4]
/** Where each stone sits and how big it is there. The last one is on the back of the hand. */
const SOCKETS = [
  [131, 118, 0.8],
  [159, 108, 0.84],
  [188, 104, 0.84],
  [217, 110, 0.84],
  [250, 145, 0.92],
  [176, 154, 1.32],
] as const
const TRAY: readonly XY[] = [
  [32, 48],
  [32, 122],
  [32, 196],
  [328, 48],
  [328, 122],
  [328, 196],
]
const RESTING = 1.22
/** The wrist, which the glove rocks around. */
const PIVOT: XY = [180, 250]

const turn = ([x, y]: XY, [cx, cy]: XY, degrees: number): XY => {
  const a = (degrees * Math.PI) / 180,
    dx = x - cx,
    dy = y - cy
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)]
}
/** The same place, seen from the root of the thumb. */
const THUMB_SOCKET = turn([250, 145], [THUMB.x, THUMB.y], -THUMB.a).map(
  (n, i) => Math.round((n - (i ? THUMB.y : THUMB.x)) * 10) / 10,
) as [number, number]
/** The ball of the thumb is round where it goes into the hand. */
const BALL = 'M-17-14V-34Q-16-50-10-51 0-56 10-51 16-50 16-34V-10Q14 12 0 12-15 10-17-14Z'
/** An armour plate standing on the origin. */
function plate(w: number, l: number, tip = false) {
  const x = w / 2
  return tip
    ? `M${1 - x} 1L${-x} ${-l * 0.45}C${-x} ${-l * 1.18} ${x} ${-l * 1.18} ${x} ${-l * 0.45}L${x - 1} 1Q0 5 ${1 - x} 1Z`
    : `M${1.5 - x} 1L${-x} ${-l * 0.6}Q${-x} ${-l} ${4 - x} ${-l}Q0 ${-l - 4} ${x - 4} ${-l}Q${x} ${-l} ${x} ${-l * 0.6}L${x - 1.5} 1Q0 5 ${1.5 - x} 1Z`
}

function Gem({ cut }: { cut: number }) {
  const { outline, top, facets } = GEMS[cut]!
  return (
    <g className="mv-gem">
      <path className="mv-gem-body" d={outline} />
      {facets.map(({ d, light }, i) => (
        <path
          key={i}
          d={d}
          fill={light > 0 ? '#fff' : '#12061f'}
          opacity={Math.abs(light) * (light > 0 ? 0.62 : 0.5)}
        />
      ))}
      <path className="mv-gem-top" d={top} />
      <path className="mv-gem-glint" d="M-4.5-3.5L1.5-6" />
    </g>
  )
}
/** Light runs from every stone to the one in the middle. */
const VEINS = [
  'M131 118Q136 142 156 150',
  'M159 108Q160 126 168 136',
  'M188 104Q188 122 183 134',
  'M217 110Q212 136 195 146',
  'M250 145Q226 168 196 160',
] as const
const SPARK =
  'M0-46L7-15 25-36 15-11 50-16 20 0 48 17 15 11 25 39 6 15 0 48-7 15-25 38-14 10-50 16-20 0-48-16-15-10-25-39-6-15Z'

/**
 * Picks up to six things. Click a stone or drag it into the glove. The button puts in the ones that
 * are missing, and a full glove can snap.
 */
export function StoneGauntlet({
  options,
  label = 'Stones',
  stones = STONES,
  value,
  defaultValue = [],
  snapLabel = 'Snap',
  fillLabel = 'Add all',
  onChange,
  onSnap,
}: ControlProps & {
  label?: string
  stones?: Stone[]
  value?: string[]
  defaultValue?: string[]
  /** The button of a full glove. */
  snapLabel?: string
  /** The button while stones are missing. */
  fillLabel?: string
  onChange?: (ids: string[]) => void
  onSnap?: (ids: string[]) => void
}) {
  const six = stones.slice(0, 6)
  const [set, setSet] = useControllable(value, defaultValue, onChange)
  const full = six.every((g) => set.includes(g.id))
  const [snapped, say] = useState(false)
  const [spent, burn] = useState(false)
  /** The stone being pointed at, so its socket can answer. */
  const [aim, point] = useState(-1)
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
        size: new Spring(inside ? SOCKETS[i]![2] : RESTING, 300, 20),
        inside,
        flying: false,
        held: false,
        wait: 0,
      }
    }),
    curl: FINGERS.map(() => new Spring(0, 520, 17)),
    jolt: new Spring(0, 520, 13),
    lean: new Spring(0, 300, 12),
    glow: new Spring(set.length / 6, 90, 16),
    fist: new Spring(0, 620, 30),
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
        if (g.wait > 0) {
          g.wait -= DT
          busy = true
          return
        }
        for (const p of [g.x, g.y, g.size]) busy = p.step() || busy
        if (g.flying && g.inside && Math.hypot(g.x.x - g.x.to, g.y.x - g.y.to) < 5) {
          g.flying = false
          g.x.v *= 0.1
          g.y.v *= 0.1
          s.jolt.v += 130
          s.lean.v += (g.x.to - 180) * 1.1
          s.glow.to = s.gems.filter((q) => q.inside && !q.flying).length / 6
          // The finger that got the stone flinches. The one on the back of the hand moves them all.
          s.curl.forEach((c, j) => {
            if (j === i || i === 5) c.v += i === 5 ? 5 : 9
          })
          impact.sound('clang', 0.5, 1 + i * 0.09)
          impact.hit(g.x.to, g.y.to, { calm: true })
        }
      })
      for (const p of [...s.curl, s.jolt, s.lean, s.glow, s.fist]) busy = p.step() || busy
      if (s.snap > 0) {
        busy = true
        const was = s.snap
        s.snap += DT
        const at = (when: number) => was < when && s.snap >= when
        // Squeeze, hold for a breath, then let everything go at once.
        if (at(0.42)) {
          s.flash = 0
          s.fist.to = 0
          s.fist.v = -16
          s.jolt.v = -420
          impact.sound('snap', 1, 0.9)
          impact.hit(180, 120, { finale: true, held: 600 })
          onSnap?.(now.current)
          say(true)
          burn(true)
        }
        if (at(1.05)) setSet([])
        if (at(1.7)) {
          s.snap = 0
          burn(false)
        }
      }
      if (s.flash < 1) {
        s.flash = Math.min(1, s.flash + DT / 0.6)
        busy = true
      }
      return busy
    },
    () => {
      const strain = s.snap > 0 && s.snap < 0.42 ? Math.sin(s.snap * 190) * 1.6 * s.fist.x : 0,
        lean = s.lean.x + strain,
        thumb = -(s.fist.x * 34) - s.curl[4]!.x * 14
      FINGERS.forEach(({ x, y, a, l }, i) => {
        const isThumb = i === 4,
          bend = clamp(s.curl[i]!.x * 0.7 + (isThumb ? s.fist.x * 0.25 : s.fist.x), -0.12, 1),
          // Let go hard enough, the fingers fan out.
          fan = Math.min(0, s.fist.x) * -a * 1.6
        parts.set('finger' + i, {
          transform: `translate(${x} ${y})rotate(${a + (isThumb ? thumb : fan)})`,
        })
        parts.set('mid' + i, { transform: `translate(0 ${-l[0] - 2 + bend * l[1] * 0.9})` })
        parts.set('tip' + i, {
          transform: `translate(0 ${-l[0] - l[1] - 4 + bend * (l[1] * 0.9 + l[2] * 0.95 + 4)})`,
        })
        parts.set('core' + i, { transform: `scale(1 ${1 - Math.max(0, bend) * 0.5})` })
      })
      // The thumb leaves its light behind when it tucks in.
      parts.set('vein4', { opacity: clamp(1 - s.fist.x * 3, 0, 1) })
      s.gems.forEach((g, i) => {
        let spot: XY = [g.x.x, g.y.x]
        if (g.inside && !g.flying && !g.held) {
          if (i === 4) spot = turn(spot, [THUMB.x, THUMB.y], thumb)
          spot = turn(spot, PIVOT, lean)
          spot = [spot[0], spot[1] + s.jolt.x]
        }
        parts.set('gem' + i, {
          transform: `translate(${spot[0]} ${spot[1]})rotate(${clamp(g.x.v / 14, -40, 40)})scale(${g.size.x})`,
        })
      })
      parts.set('glove', { transform: `translate(0 ${s.jolt.x})rotate(${lean} ${PIVOT.join(' ')})` })
      parts.set('glow', { opacity: clamp(s.glow.x * 0.85 + s.fist.x * 0.5, 0, 1) })
      const out = Math.sqrt(s.flash)
      parts.set('flash', { opacity: s.flash < 1 ? 1 - s.flash ** 2 : 0 })
      parts.set('spark', { transform: `rotate(${s.flash * 26})scale(${0.3 + out * 2.6})` })
      parts.set('rings', { transform: `scale(${0.2 + out * 2.7})` })
    },
  )
  useEffect(() => {
    let order = 0
    s.gems.forEach((g, i) => {
      const inside = set.includes(six[i]!.id),
        [x, y] = inside ? SOCKETS[i]! : TRAY[i]!
      if (inside !== g.inside) {
        g.flying = true
        // Several at once go in one after the other.
        g.wait = order++ * (inside ? 0.11 : 0.04)
        // Thrown up and over, so it lands from above.
        if (!g.held) g.y.v = inside ? -330 : -160
      }
      g.inside = inside
      if (g.held) return
      g.x.to = x
      g.y.to = y
      g.size.to = inside ? SOCKETS[i]![2] : RESTING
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
  const snap = () => {
    if (s.snap || !full) return
    s.snap = DT
    s.fist.to = 1
    impact.sound('rise', 0.7, 1.4)
    wake()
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
        over = Math.hypot(p.x - 184, p.y - 140) < 98
      const on = how === 'tap' ? !inside : how === 'drop' ? over : inside
      if (on && inside) g.flying = true
      const [x, y] = on ? SOCKETS[i]! : TRAY[i]!
      g.x.to = x
      g.y.to = y
      g.size.to = on ? SOCKETS[i]![2] : RESTING
      toggle(i, on)
      wake()
    },
  })
  const socket = (i: number, x: number, y: number) => {
    const r = SOCKETS[i]![2] * 12 + 4,
      gem = six[i]
    return (
      <g
        className="mv-gauntlet-socket"
        transform={`translate(${x} ${y})`}
        data-aim={aim === i || undefined}
        style={gem && vars({ '--gem': gem.color })}
      >
        <circle className="mv-gauntlet-rim" r={r + 3.4} fill={`url(#${id}r)`} />
        <circle className="mv-gauntlet-hole" r={r - 0.6} />
        {gem && <circle className="mv-gauntlet-ask" r={r - 4} />}
      </g>
    )
  }
  const finger = (i: number) => {
    const { w, l } = FINGERS[i]!,
      narrow = w - 1.5
    return (
      <g ref={parts.ref('finger' + i)} key={i}>
        <path
          ref={parts.ref('core' + i)}
          className="mv-gauntlet-core"
          d={plate(w - 6, l[0] + l[1] + l[2] * 0.5)}
        />
        <g ref={parts.ref('tip' + i)}>
          <path d={plate(narrow - 1, l[2], true)} fill={`url(#${id}g)`} />
          <path
            className="mv-gauntlet-lit"
            d={`M${-w * 0.24} ${-l[2] * 0.3}Q${-w * 0.24} ${-l[2] * 0.7} ${-w * 0.08} ${-l[2] * 0.82}`}
          />
        </g>
        <g ref={parts.ref('mid' + i)}>
          <path d={plate(narrow, l[1])} fill={`url(#${id}g)`} />
          <path
            className="mv-gauntlet-cut"
            d={`M${2 - narrow / 2} ${-l[1] * 0.42}Q0 ${-l[1] * 0.2} ${narrow / 2 - 2} ${-l[1] * 0.42}`}
          />
          <path className="mv-gauntlet-lit" d={`M${-w * 0.25} ${-l[1] * 0.66}V${-l[1] * 0.82}`} />
        </g>
        <path d={i === 4 ? BALL : plate(w, l[0])} fill={`url(#${id}g)`} />
        <path className="mv-gauntlet-lit" d={`M${-w * 0.27} ${-l[0] * 0.62}V${-l[0] * 0.84}`} />
        {i === 4 && socket(4, ...THUMB_SOCKET)}
      </g>
    )
  }
  return (
    <div
      ref={host}
      className="mv-c mv-gear mv-gauntlet"
      data-mv-own
      data-full={full || undefined}
      data-spent={spent || undefined}
    >
      <svg ref={svg} viewBox="0 0 360 268" role="group" aria-label={label}>
        <defs>
          <linearGradient id={id + 'g'}>
            <stop offset="0" stopColor="#c9720c" />
            <stop offset=".14" stopColor="#ffd75e" />
            <stop offset=".34" stopColor="#fff0a6" />
            <stop offset=".5" stopColor="#ffc93c" />
            <stop offset=".76" stopColor="#e2920f" />
            <stop offset="1" stopColor="#8f4705" />
          </linearGradient>
          <linearGradient id={id + 'p'} x1="0" y1="0" x2="1" y2=".8">
            <stop offset="0" stopColor="#ffe88f" />
            <stop offset=".42" stopColor="#ffc436" />
            <stop offset=".78" stopColor="#d9830d" />
            <stop offset="1" stopColor="#8f4705" />
          </linearGradient>
          <linearGradient id={id + 'r'} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fffbe0" />
            <stop offset=".5" stopColor="#ffc436" />
            <stop offset="1" stopColor="#a4570a" />
          </linearGradient>
          <radialGradient id={id + 'a'}>
            <stop offset="0" stopColor="#fff6c8" stopOpacity=".95" />
            <stop offset=".5" stopColor="#ffb61e" stopOpacity=".5" />
            <stop offset="1" stopColor="#ff8a1c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g ref={parts.ref('glow')} opacity="0">
          <circle className="mv-gauntlet-aura" cx="182" cy="136" r="142" fill={`url(#${id}a)`} />
        </g>
        {six.map((gem, i) => (
          <g key={gem.id} className="mv-gauntlet-pad" data-empty={set.includes(gem.id) || undefined}>
            <ellipse cx={TRAY[i]![0]} cy={TRAY[i]![1] + 20} rx="15" ry="3.5" />
            <text x={TRAY[i]![0]} y={TRAY[i]![1] + 37} textAnchor="middle" aria-hidden>
              {gem.label}
            </text>
          </g>
        ))}
        <g ref={parts.ref('glove')} className="mv-gauntlet-glove" onClick={snap}>
          {finger(4)}
          {[0, 3, 1, 2].map(finger)}
          <path d="M143 188H219L223 210H138Z" fill={`url(#${id}g)`} />
          <path className="mv-gauntlet-cut" d="M141 196Q181 203 221 196M140 203Q181 210 222 203" />
          <path
            d="M117 122Q116 108 132 105L160 95Q188 88 214 95 232 99 234 114L232 156Q228 184 216 194 180 203 145 194 122 176 117 122Z"
            fill={`url(#${id}p)`}
          />
          <path
            className="mv-gauntlet-shade"
            d="M221 98Q232 102 234 114L232 156Q228 184 216 194 204 198 190 198 216 176 219 146 222 120 221 98Z"
          />
          <path className="mv-gauntlet-lit" d="M124 130Q127 152 136 168" />
          <path
            className="mv-gauntlet-plate"
            d="M176 118L205 132 210 160 194 184H158L143 160 147 132Z"
            fill={`url(#${id}r)`}
          />
          <path
            className="mv-gauntlet-cut"
            d="M143 160L128 152M158 184L150 193M194 184L203 193M210 160L230 150"
          />
          <path d="M134 208Q181 199 227 208L246 260Q181 274 115 260Z" fill={`url(#${id}p)`} />
          <path className="mv-gauntlet-shade" d="M206 204L227 208 246 260Q232 264 216 265Z" />
          <path d="M132 206Q181 197 229 206L232 219Q181 210 129 219Z" fill={`url(#${id}g)`} />
          <path d="M119 249Q181 262 242 249L246 261Q181 275 115 261Z" fill={`url(#${id}g)`} />
          <path className="mv-gauntlet-cut" d="M147 220L141 251M214 220L220 251" />
          <path className="mv-gauntlet-inlay" d="M180 218L199 234 180 251 161 234Z" />
          <path className="mv-gauntlet-lit" d="M136 226L131 243" />
          {VEINS.map((d, i) => {
            const gem = six[i]
            return (
              gem && (
                <g
                  key={i}
                  ref={parts.ref('vein' + i)}
                  className="mv-gauntlet-vein"
                  data-on={set.includes(gem.id) || undefined}
                  style={vars({ '--gem': gem.color })}
                >
                  <path d={d} pathLength={1} />
                  <path d={d} pathLength={1} />
                </g>
              )
            )
          })}
          {[0, 1, 2, 3, 5].map((i) => (
            <g key={i}>{socket(i, SOCKETS[i]![0], SOCKETS[i]![1])}</g>
          ))}
        </g>
        {six.map((gem, i) => {
          const inside = set.includes(gem.id)
          return (
            <g
              key={gem.id}
              ref={parts.ref('gem' + i)}
              className="mv-gauntlet-gem"
              role="checkbox"
              tabIndex={0}
              aria-checked={inside}
              aria-label={gem.label}
              style={vars({ '--gem': gem.color })}
              onKeyDown={pressKey(() => toggle(i))}
              onPointerEnter={() => point(i)}
              onPointerLeave={() => point(-1)}
              onFocus={() => point(i)}
              onBlur={() => point(-1)}
              {...pull}
            >
              <circle className="mv-gear-reach" r="21" />
              <Gem cut={i} />
            </g>
          )
        })}
        <g className="mv-gauntlet-flash" transform="translate(180 120)">
          <g ref={parts.ref('flash')} opacity="0">
            <g ref={parts.ref('rings')}>
              {six.map((gem, i) => (
                <circle key={gem.id} r={34 + i * 6} stroke={gem.color} />
              ))}
            </g>
            <path ref={parts.ref('spark')} d={SPARK} />
          </g>
        </g>
      </svg>
      <button
        type="button"
        className="mv-gauntlet-snap"
        data-ready={full || undefined}
        onClick={() => {
          if (full) return snap()
          if (s.snap) return
          say(false)
          setSet([...set, ...six.filter((g) => !set.includes(g.id)).map((g) => g.id)])
        }}
      >
        {full ? snapLabel : fillLabel}
      </button>
      <span className="mv-sr" role="status">
        {snapped ? 'Snapped' : ''}
      </span>
    </div>
  )
}
