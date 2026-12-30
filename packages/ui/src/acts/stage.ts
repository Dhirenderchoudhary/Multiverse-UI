import { cue, type Cue } from '../audio'
import { INK, noise, type XY } from '../render/brush'
import { twin } from '../twin'
import { spring } from '../physics'
import { resolve } from '../themes'
import type { EffectOptions, Settings, Universe } from '../types'

/** One real element of the interface, held on springs while a power acts on it. */
export interface Piece {
  el: HTMLElement
  i: number
  /** Resting centre and size, in viewport pixels. */
  x: number
  y: number
  w: number
  h: number
  /** Distance and angle from the hit. */
  d: number
  a: number
  /** Current offset from rest, its velocity, and the offset the springs pull toward. */
  p: Pose
  v: Pose
  to: Pose
  k: number
  c: number
  /** Falls under gravity until it reaches `floor`, ignoring its springs. */
  fall?: { g: number; floor: number }
  opacity: number
  filter: string
  clip: string
  ghost: boolean
  base: { x: number; y: number; r: number; s: number }
}
export interface Pose {
  x: number
  y: number
  r: number
  sx: number
  sy: number
}
const rest = (): Pose => ({ x: 0, y: 0, r: 0, sx: 1, sy: 1 })
const still = (): Pose => ({ x: 0, y: 0, r: 0, sx: 0, sy: 0 })
const axes = ['x', 'y', 'r', 'sx', 'sy'] as const

export interface Stage {
  s: Settings
  root: HTMLElement
  /** The visible part of the scene. */
  box: { x: number; y: number; w: number; h: number }
  hit: XY
  /** The piece that was hit, when the hit landed on one. */
  hero?: Piece
  pieces: Piece[]
  front: CanvasRenderingContext2D
  back: CanvasRenderingContext2D
  seed: number
  pointer: { x: number; y: number }
  /** Runs once, `ms` after the act begins. */
  at: (ms: number, run: () => void) => void
  shake: (px: number) => void
  /** Holds everything still for a moment, so a blow has weight. */
  stop: (ms: number) => void
  flash: () => void
  cue: (name: Cue, gain?: number, rate?: number) => void
  ghost: (p: Piece) => Piece
  ghosts: () => Piece[]
  /** Splits a piece along a line. Returns the two halves, or nothing when the line misses it. */
  cut: (p: Piece, through: XY, angle: number) => [Piece, Piece] | undefined
  mend: (p: Piece) => void
  dust: (p: Piece, delay: number) => void
  undust: () => void
}
export interface Move {
  ms: number
  /** When the blow lands, so the sound effect word can land with it. */
  say?: number
  step?: (ms: number, dt: number) => void
  front?: (ms: number) => void
  back?: (ms: number) => void
}
export type Act = (stage: Stage) => Move

/** How far `m` is through a stretch that starts at `from` and lasts `long`, from 0 to 1. */
export const span = (m: number, from: number, long: number) => Math.min(1, Math.max(0, (m - from) / long))
export const inside = (m: number, from: number, long: number) => m >= from && m < from + long
export const smooth = (t: number) => t * t * (3 - 2 * t)

const acts: Record<Universe, () => Promise<Record<string, Act>>> = {
  marvel: () => import('./marvel').then((m) => m.marvel),
  dc: () => import('./dc').then((m) => m.dc),
  anime: () => import('./anime').then((m) => m.anime),
}
const UNITS =
  'button,a,input,select,textarea,img,video,label,h1,h2,h3,h4,h5,h6,p,li,pre,blockquote,figure,.mv-root'
const LIMIT = 28

function seen(el: Element) {
  const r = el.getBoundingClientRect()
  return r.width > 6 &&
    r.height > 6 &&
    r.bottom > 0 &&
    r.right > 0 &&
    r.top < innerHeight &&
    r.left < innerWidth
    ? r
    : undefined
}
/** Uses marked pieces when there are any. Otherwise picks the outermost ordinary elements. */
function find(root: HTMLElement) {
  const marked = [...root.querySelectorAll<HTMLElement>('[data-mv-piece]')]
  const all = marked.length ? marked : [...root.querySelectorAll<HTMLElement>(UNITS)]
  const chosen: HTMLElement[] = []
  for (const el of all) {
    if (chosen.length >= LIMIT) break
    if (el.closest('[data-mv-ghost]') || chosen.some((known) => known.contains(el))) continue
    if (seen(el)) chosen.push(el)
  }
  return chosen
}
function hold(el: HTMLElement, i: number, hit: XY): Piece {
  const r = el.getBoundingClientRect(),
    css = getComputedStyle(el)
  const x = r.x + r.width / 2,
    y = r.y + r.height / 2
  const [bx = 0, by = 0] = css.translate === 'none' ? [] : css.translate.split(' ').map(parseFloat)
  return {
    el,
    i,
    x,
    y,
    w: r.width,
    h: r.height,
    d: Math.hypot(x - hit[0], y - hit[1]),
    a: Math.atan2(y - hit[1], x - hit[0]),
    p: rest(),
    v: still(),
    to: rest(),
    k: 210,
    c: 15,
    opacity: 1,
    filter: '',
    clip: '',
    ghost: false,
    base: { x: bx, y: by, r: parseFloat(css.rotate) || 0, s: parseFloat(css.scale) || 1 },
  }
}
const owned = [
  'translate',
  'rotate',
  'scale',
  'opacity',
  'filter',
  'clipPath',
  'transition',
  'zIndex',
] as const
type Saved = [HTMLElement, Partial<Record<(typeof owned)[number] | 'position' | 'isolation', string>>]

/** The part of a rectangle on one side of a line, as a CSS polygon. */
export function side(w: number, h: number, through: XY, angle: number, keep: 1 | -1, pad = 24) {
  const nx = -Math.sin(angle) * keep,
    ny = Math.cos(angle) * keep
  const off = ([x, y]: XY) => (x - through[0]) * nx + (y - through[1]) * ny
  const corners: XY[] = [
    [-pad, -pad],
    [w + pad, -pad],
    [w + pad, h + pad],
    [-pad, h + pad],
  ]
  const out: XY[] = []
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4],
      da = off(a),
      db = off(b)
    if (da >= 0) out.push(a)
    if (da * db < 0) {
      const k = da / (da - db)
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k])
    }
  })
  return out
}
const polygon = (points: XY[]) =>
  `polygon(${points.map(([x, y]) => x.toFixed(1) + 'px ' + y.toFixed(1) + 'px').join(',')})`

const GRAINS = 9
/** Masks that deal every grain of an element to exactly one layer, left side first. */
function grains(w: number, h: number) {
  const cols = Math.max(8, Math.min(150, Math.round(w / 3))),
    rows = Math.max(6, Math.min(110, Math.round(h / 3)))
  const sheets = Array.from({ length: GRAINS }, () => {
    const c = document.createElement('canvas').getContext('2d')!
    c.canvas.width = cols
    c.canvas.height = rows
    return c
  })
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const k = (x / cols) * 0.68 + Math.random() * 0.4 - 0.04
      sheets[Math.max(0, Math.min(GRAINS - 1, Math.floor(k * GRAINS)))].fillRect(x, y, 1, 1)
    }
  return sheets.map((c) => `url(${c.canvas.toDataURL()})`)
}

let running: (() => void) | undefined
/** Pieces of a click that is still settling, so quick clicks add up instead of cutting each other off. */
let loose: { root: HTMLElement; pieces: Piece[] } | undefined

/**
 * Lets a power loose on real elements. Everything inside `root` returns to its place afterwards,
 * and stays focusable and readable the whole time.
 */
export async function perform(root: HTMLElement, options: EffectOptions, from?: { x: number; y: number }) {
  const s = resolve(options)
  const table = await acts[s.universe]()
  return begin(root, s, from, table[s.power])
}
function jolt(pieces: Piece[], from: { x: number; y: number }, force: number) {
  for (const p of pieces) {
    const dx = p.x - from.x,
      dy = p.y - from.y,
      d = Math.hypot(dx, dy)
    if (Math.abs(dx) < p.w / 2 && Math.abs(dy) < p.h / 2) continue
    const k = (force * 34000) / (d + 60)
    p.v.x += (dx / d) * k
    p.v.y += (dy / d) * k
    p.v.r += (noise(p.i, d) > 0.5 ? k : -k) * 0.06
  }
}
/** The small version: neighbours feel an ordinary click. */
export function bump(root: HTMLElement, options: EffectOptions, from: { x: number; y: number }, force = 1) {
  if (loose?.root === root) jolt(loose.pieces, from, force)
  else if (!running)
    begin(root, resolve(options), from, ({ pieces }) => {
      loose = { root, pieces }
      jolt(pieces, from, force)
      return { ms: 0 }
    })
}
function begin(root: HTMLElement, s: Settings, from: { x: number; y: number } | undefined, act: Act) {
  running?.()
  const area = root.getBoundingClientRect()
  const x0 = Math.max(0, area.x),
    y0 = Math.max(0, area.y)
  const box = {
    x: x0,
    y: y0,
    w: Math.min(innerWidth, area.right) - x0,
    h: Math.min(innerHeight, area.bottom) - y0,
  }
  if (box.w < 10 || box.h < 10) return
  const hit: XY = from ? [from.x, from.y] : [box.x + box.w / 2, box.y + box.h / 2]
  const pieces = find(root).map((el, i) => hold(el, i, hit))
  if (!pieces.length) return

  const saved: Saved[] = []
  const keep = (el: HTMLElement, extra: ('position' | 'isolation')[] = []) =>
    saved.push([el, Object.fromEntries([...owned, ...extra].map((k) => [k, el.style[k]]))])
  keep(root, ['position', 'isolation'])
  if (getComputedStyle(root).position === 'static') root.style.position = 'relative'
  root.style.isolation = 'isolate'
  for (const { el } of pieces) {
    keep(el)
    el.style.transition = 'none'
  }
  const page = document.documentElement,
    clip = page.style.overflowX
  page.style.overflowX = 'clip'

  const ratio = Math.min(2, devicePixelRatio, Math.sqrt(4000000 / (innerWidth * innerHeight)))
  const layer = (w: number, h: number, css: string, host: Element, name: string) => {
    const c = document.createElement('canvas').getContext('2d')!
    c.canvas.width = w * ratio
    c.canvas.height = h * ratio
    c.canvas.setAttribute('aria-hidden', 'true')
    c.canvas.dataset[name] = ''
    c.canvas.style.cssText = `position:${css};width:${w}px;height:${h}px;max-width:none;min-width:0;min-height:0;pointer-events:none;margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none`
    host.append(c.canvas)
    return c
  }
  const front = layer(
    innerWidth,
    innerHeight,
    'fixed;left:0;top:0;z-index:2147483645',
    root.closest('dialog[open]') ?? document.body,
    'multiverseAct',
  )
  const back = layer(
    box.w,
    box.h,
    `absolute;z-index:-1;left:${box.x - area.x - root.clientLeft}px;top:${box.y - area.y - root.clientTop}px`,
    root,
    'multiverseAct',
  )

  const seed = Math.random() * 9 + 0.1
  const sx = scrollX,
    sy = scrollY
  const pointer = { x: hit[0], y: hit[1] }
  const track = (e: PointerEvent) => {
    pointer.x = e.clientX
    pointer.y = e.clientY
  }
  addEventListener('pointermove', track, { passive: true })
  // The page belongs to the visitor. A new click or key ends the act, but mashing on does not.
  let touched = performance.now()
  const yieldTo = (e: Event) => {
    const at = performance.now(),
      mashing = e.type === 'pointerdown' && at - touched < 600
    touched = at
    if (!mashing && !loose) end()
  }
  addEventListener('pointerdown', yieldTo, true)
  addEventListener('keydown', yieldTo, true)

  const queue: [number, () => void][] = []
  const halves = new Map<Piece, [Piece, Piece]>()
  let clouds: { p: Piece; twins: HTMLElement[]; runs: Animation[] }[] = []
  let ms = 0,
    pause = 0,
    quake = 0,
    invert = 0,
    frame = 0,
    previous = performance.now(),
    settle = 0

  function ghost(p: Piece): Piece {
    const el = twin(p.el)
    p.el.parentElement!.append(el)
    const double: Piece = {
      ...p,
      el,
      ghost: true,
      p: { ...p.p },
      v: still(),
      to: { ...p.to },
      fall: undefined,
      opacity: 1,
      filter: '',
      clip: '',
    }
    all.push(double)
    return double
  }
  function drop(p: Piece) {
    p.el.remove()
    const at = all.indexOf(p)
    if (at >= 0) all.splice(at, 1)
  }
  const all = [...pieces]
  const stage: Stage = {
    s,
    root,
    box,
    hit,
    hero: pieces.find((p) => Math.abs(p.x - hit[0]) <= p.w / 2 && Math.abs(p.y - hit[1]) <= p.h / 2),
    pieces,
    front,
    back,
    seed,
    pointer,
    at: (when, run) => void queue.push([when, run]),
    shake: (px) => {
      quake = Math.max(quake, px * Math.min(1.4, s.intensity))
    },
    stop: (hold) => {
      pause = hold
    },
    flash: () => {
      if (!s.reducedFlash) invert = 60
    },
    cue: (name, gain = 1, rate = 1) => cue(s, name, gain, rate),
    ghost,
    ghosts: () => all.filter((p) => p.ghost),
    cut(p, through, angle) {
      if (halves.has(p)) return
      const local: XY = [through[0] - (p.x - p.w / 2), through[1] - (p.y - p.h / 2)]
      const parts = ([-1, 1] as const).map((keep) => side(p.w, p.h, local, angle, keep))
      if (parts.some((part) => part.length < 3)) return
      // Clip paths live in the element's own pixels, before any scale of its own.
      const k = p.w / (p.el.offsetWidth || p.w)
      const pair = parts.map((part) => {
        const half = ghost(p)
        half.clip = polygon(part.map(([x, y]) => [x / k, y / k]))
        return half
      }) as [Piece, Piece]
      p.opacity = 0
      halves.set(p, pair)
      return pair
    },
    mend(p) {
      halves.get(p)?.forEach(drop)
      halves.delete(p)
      p.opacity = 1
    },
    dust(p, delay) {
      const sheets = grains(p.w, p.h)
      const twins = sheets.map((mask) => {
        const el = twin(p.el)
        el.style.maskImage = mask
        el.style.maskSize = '100% 100%'
        el.style.translate = `${p.base.x + p.p.x}px ${p.base.y + p.p.y}px`
        p.el.parentElement!.append(el)
        return el
      })
      const runs = twins.map((el, i) => {
        const far = 50 + Math.random() * 110
        return el.animate(
          [
            { opacity: 1 },
            {
              translate: `${far}px ${-30 - Math.random() * 90}px`,
              rotate: `${(Math.random() - 0.3) * 26}deg`,
              scale: '1.06',
              opacity: 0,
            },
          ],
          { duration: 1000, delay: delay + i * 65, easing: 'cubic-bezier(.45,0,.8,.6)', fill: 'both' },
        )
      })
      p.opacity = 0
      clouds.push({ p, twins, runs })
    },
    undust() {
      for (const { p, twins, runs } of clouds) {
        for (const run of runs) {
          run.playbackRate = 1.7
          run.reverse()
        }
        const back = () => {
          p.opacity = 1
          twins.forEach((el) => el.remove())
        }
        Promise.all(runs.map((run) => run.finished)).then(back, back)
      }
      clouds = []
    },
  }

  function end() {
    loose = undefined
    cancelAnimationFrame(frame)
    running = undefined
    removeEventListener('pointermove', track)
    removeEventListener('pointerdown', yieldTo, true)
    removeEventListener('keydown', yieldTo, true)
    document.removeEventListener('visibilitychange', end)
    front.canvas.remove()
    back.canvas.remove()
    root.querySelectorAll('[data-mv-ghost]').forEach((el) => el.remove())
    for (const [el, was] of saved) {
      Object.assign(el.style, was)
      if (!el.style.length) el.removeAttribute('style')
    }
    page.style.overflowX = clip
  }
  running = end
  document.addEventListener('visibilitychange', end)
  const move = act(stage)
  // Drawings keep the frame rate of their medium. The elements themselves always move smoothly.
  const held = s.universe === 'marvel' ? 34 : s.universe === 'anime' ? 62 : 0

  function tick(now: number) {
    const elapsed = Math.min(40, Math.max(0, now - previous))
    previous = now
    if (!root.isConnected) return end()
    if (pause > 0) pause -= elapsed
    else {
      ms += elapsed
      const dt = elapsed / 1000
      for (let i = queue.length - 1; i >= 0; i--) if (queue[i][0] <= ms) queue.splice(i, 1)[0][1]()
      if (ms < move.ms) move.step?.(ms, dt)
      else if (!settle) {
        settle = ms
        for (const p of all) {
          p.to = rest()
          p.fall = undefined
          p.filter = ''
          p.clip = p.ghost ? p.clip : ''
        }
      }
      for (const p of all) {
        if (p.fall) {
          p.v.y += p.fall.g * dt
          p.p.x += p.v.x * dt
          p.p.y += p.v.y * dt
          p.p.r += p.v.r * dt
          if (p.y + p.p.y > p.fall.floor && p.v.y > 0) {
            p.p.y = p.fall.floor - p.y
            p.v.y *= -0.24
            p.v.x *= 0.5
            p.v.r *= 0.3
          }
          continue
        }
        for (const axis of axes) {
          const now = spring(p.p[axis] - p.to[axis], p.v[axis], p.k, p.c, dt)
          p.p[axis] = p.to[axis] + now.x
          p.v[axis] = now.velocity
        }
      }
    }
    quake *= 0.86
    invert -= elapsed
    for (const { el, p, base, opacity, filter, clip: cutout } of all) {
      const st = el.style
      st.translate = `${base.x + p.x}px ${base.y + p.y}px`
      st.rotate = `${base.r + p.r}deg`
      st.scale = `${base.s * p.sx} ${base.s * p.sy}`
      st.opacity = opacity === 1 ? '' : String(opacity)
      st.filter = filter
      st.clipPath = cutout
    }
    root.style.translate =
      quake > 0.4 ? `${(Math.random() - 0.5) * quake * 2}px ${(Math.random() - 0.5) * quake * 2}px` : ''
    root.style.filter = invert > 0 ? 'invert(1) grayscale(1) contrast(1.6)' : ''

    const m = held ? Math.floor(ms / held) * held + 1 : ms
    front.setTransform(1, 0, 0, 1, 0, 0)
    front.clearRect(0, 0, front.canvas.width, front.canvas.height)
    back.setTransform(1, 0, 0, 1, 0, 0)
    back.clearRect(0, 0, back.canvas.width, back.canvas.height)
    if (ms < move.ms) {
      front.setTransform(ratio, 0, 0, ratio, (sx - scrollX) * ratio, (sy - scrollY) * ratio)
      back.setTransform(ratio, 0, 0, ratio, -box.x * ratio, -box.y * ratio)
      for (const [c, paint] of [
        [front, move.front],
        [back, move.back],
      ] as const) {
        c.save()
        paint?.(m)
        c.restore()
      }
    } else {
      const calm = all.every(
        ({ p, v }) =>
          Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.r) + Math.abs(p.sx - 1) * 60 + Math.abs(p.sy - 1) * 60 <
            0.7 && Math.abs(v.x) + Math.abs(v.y) < 14,
      )
      if ((calm && !root.querySelector('[data-mv-ghost]')) || ms - settle > 1500) return end()
    }
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
  return { box, say: move.say ?? 300, pieces }
}
export const inkOf = (s: Settings) => INK[s.universe]
/** Where a piece is right now. */
export const now = (p: Piece): XY => [p.x + p.p.x, p.y + p.p.y]
export const kick = (p: Piece, force: number, angle = p.a, spin = 0) => {
  p.v.x += Math.cos(angle) * force
  p.v.y += Math.sin(angle) * force
  p.v.r += spin
}
export const others = ({ pieces, hero }: Stage) => pieces.filter((p) => p !== hero)
export const byDistance = (pieces: Piece[]) => [...pieces].sort((a, b) => a.d - b.d)
export const send = (p: Piece, x: number, y: number) => {
  p.to.x = x - p.x
  p.to.y = y - p.y
}
/** Keeps a piece that takes another's place inside the scene. */
export const fit = (x: number, p: Piece, box: Stage['box']) =>
  Math.max(box.x + p.w / 2, Math.min(box.x + box.w - p.w / 2, x))
export { rest }
