import { twin } from '../twin'
import { themes } from '../themes'
import type { Power, Settings } from '../types'

/** One key drawing of a move. Anything left out is at rest. */
export interface Pose {
  /** Milliseconds from the release. */
  at: number
  x?: number
  y?: number
  /** Degrees, clockwise. */
  r?: number
  sx?: number
  sy?: number
  /** Horizontal lean in degrees. */
  lean?: number
  /** Degrees around the vertical axis, for turning a control like a card. */
  flip?: number
  opacity?: number
  filter?: string
  clip?: string
  /** How the move travels from this pose to the next. `cut` holds the pose, then jumps. */
  ease?: keyof typeof EASE
}
export interface Motion {
  /** When the blow lands. The burst, the sound and the word all wait for it. Keep it under 260. */
  hit: number
  /** The first pose is always rest. The last one is where the settling wobble starts. */
  poses: Pose[]
  /** Wobble after the last pose. `decay` is how fast it dies out. */
  settle?: { ms: number; hz: number; decay: number }
  /** Copies that repeat the move a little later and fade out behind it. */
  echo?: { count: number; gap: number; filter?: string }
  /** Splits the control in two along a line, then closes it. */
  cut?: { from: number; until: number; angle: number; slide: number; gap: number }
}
export type Move = (size: { w: number; h: number; seed: number }) => Motion

const EASE = {
  linear: 'linear',
  /** Falls or lunges into the next pose. */
  in: 'cubic-bezier(.6,0,.95,.5)',
  /** Fires out of this pose and coasts. */
  out: 'cubic-bezier(.08,.85,.25,1)',
  io: 'cubic-bezier(.6,0,.3,1)',
  /** Goes a little too far, then comes back. */
  over: 'cubic-bezier(.3,1.7,.5,1)',
  cut: 'steps(1,end)',
}
/** Controls that get the whole move. Panels and cards only feel a part of it. */
const small = (w: number, h: number) => w <= 270 && h <= 130
const ID = 'mv-move'

export const stopMove = (face: HTMLElement) => {
  const running = face.getAnimations().filter((a) => a.id === ID)
  running.forEach((a) => a.cancel())
  return running.length > 0
}

/** Plays a power's move on a control and returns when its blow lands and how high it goes after it. */
export function playMove(root: HTMLElement, face: HTMLElement, s: Settings, move: Move, lean = false) {
  stopMove(face)
  root.querySelectorAll(':scope > [data-mv-ghost]').forEach((el) => el.remove())
  const b = face.getBoundingClientRect(),
    whole = !lean && small(b.width, b.height)
  const { hit, poses, settle, echo, cut } = move({ w: b.width, h: b.height, seed: Math.random() * 9 + 0.1 })
  const theme = themes[s.power as Power]
  const pace = Math.max(0.4, Math.min(2.5, s.duration / theme.duration))
  const q = (whole ? 1 : lean ? 0.34 : 0.2) * Math.min(1.5, s.intensity)
  // A control thrown past the edge of the window would make the page scroll sideways.
  const left = -Math.max(0, b.left - 4),
    right = Math.max(0, document.documentElement.clientWidth - b.right - 4)
  const place = (p: Pose, k = 1) => {
    const x = Math.max(left, Math.min(right, (p.x ?? 0) * q * k))
    const sx = 1 + ((p.sx ?? 1) - 1) * q * k,
      sy = 1 + ((p.sy ?? 1) - 1) * q * k
    const flip = whole && p.flip ? `perspective(500px) rotateY(${p.flip * k}deg) ` : ''
    return `translate(${x.toFixed(2)}px,${((p.y ?? 0) * q * k).toFixed(2)}px) ${flip}rotate(${((p.r ?? 0) * q * k).toFixed(2)}deg) skewX(${((p.lean ?? 0) * q * k).toFixed(2)}deg) scale(${Math.max(0, sx).toFixed(3)},${Math.max(0, sy).toFixed(3)})`
  }
  const wobble = settle ?? { ms: 420, hz: 5, decay: 8 }
  const steady = theme.damping ? Math.max(0.5, Math.min(2, s.damping / theme.damping)) : 1
  const last = poses[poses.length - 1],
    total = last.at + wobble.ms
  const track: Keyframe[] = [{ offset: 0, transform: place({ at: 0 }), easing: EASE.out }],
    look: Keyframe[] = [{ offset: 0, opacity: 1, filter: 'none', clipPath: 'none' }]
  for (const p of poses) {
    const offset = p.at / total,
      easing = EASE[p.ease ?? 'out']
    track.push({ offset, transform: place(p), easing })
    look.push({
      offset,
      opacity: p.opacity ?? 1,
      filter: p.filter ?? 'none',
      clipPath: p.clip ?? 'none',
      easing: p.ease === 'cut' ? EASE.cut : 'linear',
    })
  }
  const STEPS = 22
  for (let i = 1; i <= STEPS; i++) {
    const t = (i / STEPS) * (wobble.ms / 1000)
    const k = i === STEPS ? 0 : Math.exp(-wobble.decay * steady * t) * Math.cos(t * wobble.hz * Math.PI * 2)
    track.push({ offset: (last.at + (i / STEPS) * wobble.ms) / total, transform: place(last, k) })
  }
  look.push({ offset: 1, opacity: 1, filter: 'none', clipPath: 'none' })
  const duration = total * pace,
    timing = { duration, id: ID }
  // The control may carry a transform of its own, so the move is added on top of it.
  face.animate(track, { ...timing, composite: 'add' })
  if (whole && poses.some((p) => p.opacity !== undefined || p.filter || p.clip)) face.animate(look, timing)

  const ghost = (frames: Keyframe[][], delay: number, under: boolean) => {
    const el = twin(face)
    if (under) el.style.zIndex = '-1'
    root.append(el)
    const runs = frames.map((f, i) =>
      el.animate(f, { duration, delay, fill: 'both', composite: i ? 'replace' : 'add' }),
    )
    Promise.all(runs.map((run) => run.finished)).then(
      () => el.remove(),
      () => el.remove(),
    )
  }
  if (whole && echo)
    for (let i = 1; i <= echo.count; i++) {
      const peak = 0.75 * (1 - (i - 1) / echo.count)
      ghost(
        [
          track,
          [
            { opacity: 0, filter: echo.filter ?? 'none' },
            { offset: 0.08, opacity: peak, filter: echo.filter ?? 'none' },
            { offset: last.at / total, opacity: peak * 0.7, filter: echo.filter ?? 'none' },
            { offset: Math.min(0.99, (last.at + 90) / total), opacity: 0, filter: echo.filter ?? 'none' },
            { opacity: 0, filter: echo.filter ?? 'none' },
          ],
        ],
        i * echo.gap * pace,
        true,
      )
    }
  if (whole && cut) {
    const { from, until, angle, slide, gap } = cut,
      a = (angle * Math.PI) / 180,
      far = b.width + b.height
    const w = face.offsetWidth,
      h = face.offsetHeight
    face.animate(
      [
        { opacity: 1, easing: EASE.cut },
        { offset: from / total, opacity: 0, easing: EASE.cut },
        { offset: until / total, opacity: 1 },
        { opacity: 1 },
      ],
      timing,
    )
    for (const way of [-1, 1]) {
      const ux = Math.cos(a),
        uy = Math.sin(a),
        nx = -uy * way,
        ny = ux * way
      const line = [
        [w / 2 - ux * far, h / 2 - uy * far],
        [w / 2 + ux * far, h / 2 + uy * far],
        [w / 2 + ux * far + nx * far, h / 2 + uy * far + ny * far],
        [w / 2 - ux * far + nx * far, h / 2 - uy * far + ny * far],
      ]
      const apart = `translate(${(ux * slide * way + nx * gap) * q}px,${(uy * slide * way + ny * gap) * q}px) rotate(${way * 3 * q}deg)`
      const at = (ms: number) => ms / total
      const clipPath = `polygon(${line.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`
      ghost(
        [
          [
            { transform: 'translate(0,0)' },
            { offset: at(from), transform: 'translate(0,0)', easing: EASE.out },
            { offset: at(from + (until - from) * 0.45), transform: apart, easing: EASE.in },
            { offset: at(until), transform: 'translate(0,0)' },
            { transform: 'translate(0,0)' },
          ],
          [
            { opacity: 0, clipPath, easing: EASE.cut },
            { offset: at(from), opacity: 1, clipPath, easing: EASE.cut },
            // The halves stay a beat longer, so the real control is never missing between them.
            { offset: Math.min(0.99, at(until + 45)), opacity: 0, clipPath },
            { opacity: 0, clipPath },
          ],
        ],
        0,
        false,
      )
    }
  }
  const up = poses.filter((p) => p.at >= hit).map((p) => -(p.y ?? 0) * q)
  return whole || lean ? { hit: hit * pace, rise: Math.max(0, ...up) } : { hit: 0, rise: 0 }
}
