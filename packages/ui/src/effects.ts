import { sound } from './audio'
import { resolve } from './themes'
import { move } from './physics'
import { pull, ribbon, type Trail } from './render/trail'
import type { Gesture, EffectOptions, Power, Settings, Universe } from './types'
import type { Brush, Paint } from './render/brush'
import type { Shout } from './render/word'
export type { Gesture, EffectOptions, Power, Settings, Universe } from './types'
export { resolve, collections, themes } from './themes'

const groups = {
  marvel: () => import('./render/marvel').then((m) => m.marvel),
  dc: () => import('./render/dc').then((m) => m.dc),
  anime: () => import('./render/anime').then((m) => m.anime),
}
const cache: Partial<Record<Universe, Promise<Record<string, Paint>>>> = {}
let ink: typeof import('./render/brush') | undefined, word: typeof import('./render/word') | undefined
const paints = (u: Universe) =>
  (cache[u] ??= groups[u]().catch((e) => {
    delete cache[u]
    throw e
  }))
/** Fetches a power's drawings ahead of the first click, so its first burst is not late. */
export function ready(options: EffectOptions = {}) {
  void Promise.all([tools(), paints(resolve(options).universe)]).catch(() => {})
}
/** Drawing tools load with the first use, so pages that never fire a burst do not pay for them. */
const tools = () =>
  Promise.all([import('./render/brush'), import('./render/word')]).then(([a, b]) => {
    ink = a
    word = b
  })
type Mode =
  'smoke' | 'stone' | 'spark' | 'flame' | 'chip' | 'bubble' | 'ink' | 'dust' | 'star' | 'confetti' | 'leaf'
const modes: Record<Power, Mode> = {
  'arc-reactor': 'spark',
  'thunder-god': 'star',
  'web-slinger': 'ink',
  'mystic-portal': 'spark',
  'gamma-rage': 'stone',
  vibranium: 'chip',
  'chaos-magic': 'flame',
  'cosmic-infinity': 'dust',
  symbiote: 'ink',
  'star-shield': 'star',
  'adamantium-claws': 'spark',
  'quantum-shrink': 'dust',
  'hellfire-rider': 'flame',
  'dark-vigilante': 'smoke',
  'solar-strength': 'flame',
  'speed-force': 'spark',
  'emerald-constructs': 'chip',
  'amazon-warrior': 'star',
  'ocean-king': 'bubble',
  'chaos-carnival': 'confetti',
  'cosmic-tyrant': 'stone',
  'absolute-zero': 'chip',
  'poison-garden': 'leaf',
  'emerald-archer': 'spark',
  'fear-toxin': 'smoke',
  chakra: 'smoke',
  'dragon-ball': 'flame',
  'jujutsu-kaisen': 'ink',
  'demon-slayer': 'leaf',
  'one-piece': 'smoke',
  'attack-on-titan': 'stone',
  bleach: 'ink',
  'solo-leveling': 'dust',
  'my-hero-academia': 'star',
  'chainsaw-man': 'spark',
  'hunter-x-hunter': 'chip',
  'classic-anime': 'confetti',
  'one-punch-man': 'stone',
  jojo: 'star',
  'fullmetal-alchemist': 'chip',
  'sailor-moon': 'star',
}
type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  spin: number
  life: number
  color: string
}
type Burst = {
  g: Gesture
  scrollX: number
  scrollY: number
  s: Settings
  paint?: Paint
  seed: number
  mode: Mode
  start: number
  radius: number
  ttl: number
  parts: Particle[]
  box: [number, number]
  under?: Under
  /** Panels and cards keep their text clear, so nothing is painted over them. */
  panel: boolean
}
/** Canvas slipped beneath a control, so bursts erupt from behind it and its label stays readable. */
type Under = { canvas: HTMLCanvasElement; c: CanvasRenderingContext2D; x: number; y: number; dpr: number }
const unders = new Map<HTMLElement, Under>()
const shouts = new Map<HTMLElement | null, Shout>()
const trails = new Map<Power, Trail>()
const pool: Particle[] = [],
  live: Burst[] = []
let surface: HTMLCanvasElement | undefined,
  ctx: CanvasRenderingContext2D | null = null,
  frame = 0,
  previous = 0,
  quality = 1,
  dpr = 1
function fit() {
  if (!surface || !ctx) return
  dpr = Math.min(2, devicePixelRatio, Math.sqrt(4000000 / (innerWidth * innerHeight)))
  surface.width = innerWidth * dpr
  surface.height = innerHeight * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}
function overlay(g: Gesture) {
  if (!surface) {
    surface = document.createElement('canvas')
    surface.setAttribute('aria-hidden', 'true')
    surface.dataset.multiverse = ''
    surface.style.cssText =
      'position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;z-index:2147483646;pointer-events:none'
    ctx = surface.getContext('2d')
    fit()
    window.addEventListener('resize', fit)
    document.addEventListener('visibilitychange', cleanup)
  }
  const host = g.target?.closest('dialog[open]') ?? document.querySelector('dialog[open]') ?? document.body
  if (surface.parentElement !== host) host.appendChild(surface)
}
function cleanup() {
  cancelAnimationFrame(frame)
  frame = 0
  for (const b of live) pool.push(...b.parts)
  live.length = 0
  shouts.clear()
  for (const under of unders.values()) under.canvas.remove()
  unders.clear()
  trails.clear()
  pool.length = Math.min(500, pool.length)
  window.removeEventListener('resize', fit)
  document.removeEventListener('visibilitychange', cleanup)
  surface?.remove()
  surface = undefined
  ctx = null
}
function slip(
  root: HTMLElement,
  x: number,
  y: number,
  w: number,
  h: number,
  size: number,
): Under | undefined {
  const known = unders.get(root)
  if (known) return known
  const c = document.createElement('canvas').getContext('2d')
  if (!c) return
  // Stop at the viewport edge so a burst near it cannot add a scrollbar.
  const x0 = Math.max(0, x - w),
    x1 = Math.min(document.documentElement.clientWidth, x + w),
    y0 = y - h
  if (x1 - x0 < 2) return
  const rect = root.getBoundingClientRect(),
    ratio = Math.min(2, devicePixelRatio)
  const canvas = c.canvas
  canvas.width = (x1 - x0) * ratio
  canvas.height = h * 2 * ratio
  canvas.setAttribute('aria-hidden', 'true')
  canvas.dataset.multiverseUnder = ''
  canvas.style.cssText = `position:absolute;z-index:-1;pointer-events:none;max-width:none;margin:0;left:${(x0 - rect.x) / size}px;top:${(y0 - rect.y) / size}px;width:${(x1 - x0) / size}px;height:${(h * 2) / size}px`
  root.appendChild(canvas)
  const under = { canvas, c, x: x0 + scrollX, y: y0 + scrollY, dpr: ratio }
  unders.set(root, under)
  return under
}
function draw(c: CanvasRenderingContext2D, p: Particle, b: Burst, t: number) {
  if (!ink) return
  const { x, y, color } = p,
    { universe } = b.s
  const size = p.size * (1 - t) ** 0.6,
    line = ink.INK[universe]
  if (size < 0.6) return
  switch (b.mode) {
    case 'smoke':
      ink.puff(
        c,
        x,
        y,
        size * 1.5,
        universe === 'dc' ? '#3a4058' : '#fff',
        universe === 'dc' ? '#141827' : '#cfdcff',
        line,
        p.spin,
      )
      return
    case 'stone':
    case 'chip':
      ink.chunk(c, x, y, size * 0.8, t * p.spin + p.spin, ['#fff', color, line], line)
      return
    case 'spark':
    case 'dust': {
      const l = Math.hypot(p.vx, p.vy) || 1,
        k = Math.min(26, size * 1.2 + l * 0.05)
      c.fillStyle = color
      c.fill(
        ink.blade(
          [
            [x, y],
            [x - (p.vx / l) * k, y - (p.vy / l) * k],
          ],
          (u) => size * 0.9 * (1 - u),
        ),
      )
      return
    }
    case 'star':
      ink.ink(c, ink.twinkle(x, y, size * 1.7), color, line, 1.2)
      return
  }
  c.save()
  c.translate(x, y)
  c.rotate(t * p.spin)
  const shape = new Path2D()
  if (b.mode === 'ink' || b.mode === 'bubble') shape.ellipse(0, 0, size * 0.7, size, 0, 0, Math.PI * 2)
  else if (b.mode === 'confetti') shape.rect(-size, -size * 0.45, 2 * size, size * 0.9)
  else {
    shape.moveTo(0, size)
    shape.bezierCurveTo(size * 1.8, 0, 0, -size, 0, -2.4 * size)
    shape.quadraticCurveTo(-size * 1.7, 0, 0, size)
  }
  ink.ink(c, shape, b.mode === 'bubble' ? '#eaffff' : color, line, 1.3)
  c.restore()
}
/** Marvel and anime are drawn on held frames. DC moves continuously. */
const HOLD: Record<Universe, number> = { marvel: 42, dc: 0, anime: 83 }
type Drawn = Pick<Burst, 'g' | 's' | 'paint' | 'seed' | 'radius' | 'ttl' | 'box'>
function paint(c: CanvasRenderingContext2D, b: Drawn, ms: number, back: boolean) {
  if (!ink || !b.paint) return
  const { s, g } = b,
    [w, h] = b.box
  const hold = HOLD[s.universe]
  // Held frames start on their second drawing, otherwise the first one would be blank.
  const t = Math.min(0.999, (hold ? (Math.floor(ms / hold) + 0.7) * hold : ms) / b.ttl)
  const brush: Brush = { c, back, s, g, t, r: b.radius, w, h, seed: b.seed }
  c.save()
  c.translate(g.x, g.y)
  // Ink never fades. Shapes are eaten away and then cut, except in DC where light is allowed to die out.
  if (hold && t > 0.88) {
    c.restore()
    return
  }
  c.globalAlpha = (s.reducedFlash ? 0.5 : 1) * (hold ? 1 : Math.min(1, (1 - t) * 5))
  if (g.phase === 'charge' || g.phase === 'restore') {
    if (back) ink.gather(brush)
  } else if (back && !s.reducedFlash && s.universe !== 'dc' && ms < 45) {
    // One impact frame in pure black and white.
    const k = b.radius
    ink.ink(c, ink.star(14, w + k, h + k * 0.86, 0.5, b.seed), ink.INK[s.universe], '#fff', 3)
    ink.ink(c, ink.star(14, w + k * 0.6, h + k * 0.5, 0.55, b.seed + 1), '#fff', '#fff', 0)
  } else b.paint(brush)
  c.restore()
}
function tick(now: number) {
  if (!ctx || (!live.length && !trails.size && !shouts.size)) {
    cleanup()
    return
  }
  const c = ctx,
    elapsed = Math.max(0, now - previous),
    dt = Math.min(0.04, elapsed / 1000)
  previous = now
  quality = Math.min(1, Math.max(0.27, quality + (elapsed > 26 ? -0.075 : 0.009)))
  c.clearRect(0, 0, innerWidth, innerHeight)
  for (const { canvas, c } of unders.values()) {
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, canvas.width, canvas.height)
  }
  for (let j = live.length - 1; j >= 0; j--) {
    const b = live[j]
    if (now - b.start >= b.ttl || b.g.target?.isConnected === false) {
      pool.push(...b.parts)
      live.splice(j, 1)
    }
  }
  for (const b of live) {
    const { g, s, parts, under } = b
    const ms = Math.max(0, now - b.start),
      t = ms / b.ttl
    if (under) {
      const { c: low, dpr: k } = under
      low.setTransform(k, 0, 0, k, (b.scrollX - under.x) * k, (b.scrollY - under.y) * k)
      paint(low, b, ms, true)
    }
    c.save()
    if (g.target) c.translate(b.scrollX - scrollX, b.scrollY - scrollY)
    if (!under) paint(c, b, ms, true)
    if (!b.panel) paint(c, b, ms, false)
    c.globalAlpha = s.reducedFlash ? 0.5 : 1
    const inward = g.phase === 'charge' || g.phase === 'restore'
    for (const p of parts) {
      if (t >= p.life) continue
      if (inward || s.power === 'jujutsu-kaisen') {
        const k = (inward ? 18 : 11 * Math.cos(t * 6)) * dt
        p.vx += (g.x - p.x) * k
        p.vy += (g.y - p.y) * k
      }
      move(p, dt, s.gravity, 1.9, Math.min(innerHeight, g.y + 110))
      draw(c, p, b, t / p.life)
    }
    c.restore()
  }
  for (const [root, under] of unders)
    if (!live.some((b) => b.under === under)) {
      under.canvas.remove()
      unders.delete(root)
    }
  for (const [id, trail] of trails) if (!ribbon(c, trail, now, dt)) trails.delete(id)
  if (word)
    for (const [key, item] of shouts)
      if (key?.isConnected === false || !word.shout(c, item, now)) shouts.delete(key)
  if (live.length || trails.size || shouts.size) frame = requestAnimationFrame(tick)
  else cleanup()
}
/** Puts the power's sound effect word above a hit. */
function call(g: Gesture, s: Settings, size: number, start: number) {
  const [w, h] = g.box ? [g.box[0] / 2, g.box[1] / 2] : [26, 20]
  const seed = Math.random() * 7 + 0.1,
    reach = Math.min(innerWidth / 2, size * 1.9)
  shouts.set(g.target ?? null, {
    s,
    x: Math.max(reach, Math.min(innerWidth - reach, g.x + (seed % 2 > 1 ? 1 : -1) * w * 0.3)),
    y: Math.max(size * 0.62, g.y - h - size * 0.42 - (g.box?.[1] ? 20 : 0) - (g.rise ?? 0)),
    size,
    start,
    ttl: Math.max(860, s.duration * 0.95),
    seed,
  })
}
/** The spot in a scene where a word hides the least, counting headings most, near the hit when tied. */
function clear(
  box: { x: number; y: number; w: number; h: number },
  pieces: readonly { el: HTMLElement; x: number; y: number; w: number; h: number }[],
  size: number,
  hx: number,
  hy: number,
): [number, number] {
  const w = size * 1.5,
    h = size * 0.5
  let best: [number, number] = [hx, hy],
    least = Infinity
  for (let i = 0; i <= 10; i++)
    for (let j = 0; j <= 10; j++) {
      const x = Math.max(w, Math.min(innerWidth - w, box.x + (box.w * i) / 10)),
        y = Math.max(h + 80, Math.min(innerHeight - h, box.y + (box.h * j) / 10))
      let cost = Math.hypot(x - hx, y - hy) * size * 0.12
      for (const p of pieces) {
        const over =
          Math.max(0, Math.min(x + w, p.x + p.w / 2) - Math.max(x - w, p.x - p.w / 2)) *
          Math.max(0, Math.min(y + h, p.y + p.h / 2) - Math.max(y - h, p.y - p.h / 2))
        cost += over * (/^H[1-3]$/.test(p.el.tagName) ? 4 : 1)
      }
      // The hit itself stays visible.
      if (Math.abs(x - hx) < w && Math.abs(y - hy) < h + 60) cost += w * h * 2
      if (cost < least) {
        least = cost
        best = [x, y]
      }
    }
  return best
}
function wake(g: Gesture) {
  overlay(g)
  if (!frame) {
    previous = performance.now()
    frame = requestAnimationFrame(tick)
  }
}
const lasting = (s: Settings) => s.duration * (s.universe === 'dc' ? 1.2 : 1.3)
export interface BurstPlayer {
  /** How long the burst lasts, in milliseconds. */
  duration: number
  /**
   * Draws the burst as it looks `ms` after the hit, centred on the origin of `c`. `box` is the width
   * and height of the thing it surrounds. Draw the `back` layer behind that thing and `front` over it.
   */
  draw: (
    c: CanvasRenderingContext2D,
    ms: number,
    look?: { box?: [number, number]; layer?: 'back' | 'front'; seed?: number },
  ) => void
}
/** Loads a burst you draw yourself, for previews, posters and canvases with their own clock. */
export async function loadBurst(options: EffectOptions = {}): Promise<BurstPlayer> {
  const s = resolve(options)
  const [table] = await Promise.all([paints(s.universe), tools()])
  const duration = Math.max(100, lasting(s)),
    radius = Math.min(620, s.radius * Math.sqrt(s.intensity))
  return {
    duration,
    draw(c, ms, { box = [52, 40] as [number, number], layer, seed = 1 } = {}) {
      if (s.intensity <= 0 || ms < 0 || ms >= duration) return
      const b: Drawn = {
        g: { x: 0, y: 0, phase: 'release', box },
        s,
        paint: table[s.power],
        seed,
        radius,
        ttl: duration,
        box: [box[0] / 2, box[1] / 2],
      }
      if (layer !== 'front') paint(c, b, ms, true)
      if (layer !== 'back') paint(c, b, ms, false)
    },
  }
}
function spawn(g: Gesture, s: Settings, speak: boolean) {
  const phase = g.phase ?? 'release'
  // A press only squashes the control. The hit belongs to the release.
  if (phase === 'press') return
  const trail = phase === 'trail' || phase === 'hover' || phase === 'change'
  const factor = trail ? (phase === 'change' ? 0.36 : 0.18) : g.calm ? 0.55 : 1
  const now = performance.now()
  const vx = g.vx || 0,
    vy = g.vy || 0,
    speed = Math.min(2, Math.hypot(vx, vy))
  const radius = Math.min(
    620,
    s.radius * factor * Math.sqrt(s.intensity) * (1 + Math.min(1, (g.held || 0) / 1400) * 0.4 + speed * 0.08),
  )
  const seed = Math.random() * 7 + 0.1
  const mode = modes[s.power]
  const box: [number, number] = g.box ? [g.box[0] / 2, g.box[1] / 2] : [26, 20]
  const b: Burst = {
    g,
    s,
    scrollX,
    scrollY,
    mode,
    radius,
    box,
    start: now,
    // Held drawings need a beat longer to read than a continuous move does.
    ttl: Math.max(100, trail ? s.duration * 0.36 : lasting(s)),
    parts: [],
    seed,
    panel: g.calm || (!g.box && !!g.target && (g.target.offsetWidth > 270 || g.target.offsetHeight > 130)),
  }
  const big = phase === 'release' || phase === 'destroy'
  if (!trail) {
    void paints(s.universe)
      .then((paints) => {
        b.paint = paints[s.power]
      })
      .catch(() => {})
    const root = g.target?.closest<HTMLElement>('.mv-root')
    if (root) b.under = slip(root, g.x, g.y, box[0] + s.radius * 2.2, box[1] + s.radius * 2.2, s.size)
  }
  if (big && speak && s.lettering && !g.calm && (g.box || !g.target))
    call(
      g,
      s,
      Math.min(92, 58 + box[1] * 0.35) * (1 + 0.07 * (g.combo || 0)) * Math.min(1.15, s.intensity ** 0.4),
      now,
    )
  if (big && (s.power === 'web-slinger' || s.power === 'thunder-god') && g.target && !g.anchors) {
    const anchors: [number, number][] = []
    const card = g.target.closest('[data-id]')
    for (const node of [card?.previousElementSibling, card?.nextElementSibling]) {
      const rect = node?.querySelector('.mv-root')?.getBoundingClientRect()
      if (!rect || rect.top > innerHeight || rect.bottom < 0) continue
      const x = rect.x + rect.width / 2,
        y = rect.y + rect.height / 2
      if (Math.hypot(x - g.x, y - g.y) < 540) anchors.push([x, y])
    }
    b.g = { ...g, anchors }
  }
  const limit = innerWidth < 600 ? 90 : 220
  const left = Math.max(0, limit - live.reduce((n, x) => n + x.parts.length, 0))
  // Clouds and blocks are large drawings, so a few of them carry the same weight as many sparks.
  const heavy = mode === 'smoke' || mode === 'stone' || mode === 'chip'
  const count = Math.min(
    left,
    Math.round(
      s.particles *
        quality *
        factor *
        s.intensity *
        (heavy ? 0.28 : 0.6) *
        (trail ? 0.7 : 1) *
        (1 + 0.1 * (g.combo || 0)),
    ),
  )
  const rainbow = mode === 'confetti' || seed > 6.97
  const incoming = phase === 'charge' || phase === 'restore'
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.283,
      v = (radius * (0.8 + Math.random() * 1.7) * 1900) / b.ttl
    const p = pool.pop() ?? ({} as Particle)
    p.x = g.x + Math.cos(a) * (incoming ? radius : trail ? 3 : box[0])
    p.y = g.y + Math.sin(a) * (incoming ? radius : trail ? 3 : box[1])
    if (phase === 'destroy' && mode === 'dust') {
      p.x += (Math.random() - 0.5) * 130
      p.y += (Math.random() - 0.5) * 44
    }
    p.vx = incoming ? 0 : Math.cos(a) * v + Math.max(-4, Math.min(4, vx)) * 42
    p.vy = incoming ? 0 : Math.sin(a) * v + Math.max(-4, Math.min(4, vy)) * 42 - (s.gravity > 300 ? 100 : 0)
    p.life = 0.42 + Math.random() * 0.58
    p.spin = (Math.random() - 0.5) * 12
    p.size = (3 + Math.random() * (heavy ? 7 : 5)) * (trail ? 0.6 : 1)
    p.color = rainbow
      ? ['#ffc928', '#e3312c', '#04dc86', '#366bff', '#c248ea', '#ff9134'][i % 6]
      : i % 3
        ? s.secondary
        : s.primary
    b.parts.push(p)
  }
  if (phase === 'trail' && s.trail > 0) trails.set(s.power, pull(trails.get(s.power), g, s, now))
  if (!b.parts.length && trail && !trails.size) return
  if (live.length > 24) pool.push(...live.shift()!.parts)
  if (!trail || b.parts.length) live.push(b)
  wake(g)
}
const allowed = (s: Settings) =>
  s.intensity > 0 && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Lets a power loose on real elements. Everything visible inside `root` is thrown, cut, flooded or
 * dusted, then returns to its place. Mark elements with `data-mv-piece` to choose what is affected.
 */
export function unleash(
  root: HTMLElement,
  options: EffectOptions = {},
  from?: { x: number; y: number },
): Promise<void> {
  const s = resolve(options)
  if (typeof window === 'undefined' || !allowed(s)) return Promise.resolve()
  const b = root.getBoundingClientRect(),
    x = from?.x ?? b.x + b.width / 2,
    y = from?.y ?? Math.min(innerHeight, Math.max(0, b.y) + Math.min(b.height, innerHeight) / 2)
  return Promise.all([import('./acts/stage'), tools()])
    .then(([stage]) => stage.perform(root, s, { x, y }))
    .then((act) => {
      if (!s.lettering || !act) return
      const size = innerWidth < 600 ? 70 : 104
      const [wx, wy] = clear(act.box, act.pieces, size, x, y)
      // `call` lifts the word above a control. This one is already where it belongs.
      const g: Gesture = { x: wx, y: wy + size * 0.42, box: [0, 0] }
      call(g, s, size, performance.now() + act.say)
      wake(g)
    })
    .catch(() => {})
}
/** Knocks the neighbours of an ordinary click. */
export function bump(root: HTMLElement, options: EffectOptions, from: { x: number; y: number }, force = 1) {
  const s = resolve(options)
  if (typeof window === 'undefined' || !allowed(s)) return
  void import('./acts/stage').then((stage) => stage.bump(root, s, from, force * s.intensity)).catch(() => {})
}
export function emit(gesture: Gesture, options: EffectOptions = {}) {
  if (typeof window === 'undefined' || !Number.isFinite(gesture.x) || !Number.isFinite(gesture.y)) return
  const s = resolve(options)
  sound(s, gesture)
  if (!allowed(s)) return
  if (!ink) void tools().catch(() => {})
  spawn(gesture, s, true)
  if (s.chaos && s.chaos !== s.power)
    spawn(
      gesture,
      resolve({
        power: s.chaos,
        intensity: s.intensity * 0.75,
        reducedFlash: s.reducedFlash,
        particles: s.particles * 0.6,
        radius: s.radius * 0.9,
        size: s.size,
      }),
      false,
    )
}
