import { sound } from './audio'
import { resolve } from './themes'
import { move } from './physics'
import { pull, ribbon, type Trail } from './render/trail'
import type { Gesture, EffectOptions, Power, Settings, Universe } from './types'
import type { Paint } from './render/brush'
export type { Gesture, EffectOptions, Power, Settings, Universe } from './types'
export { resolve, collections, themes } from './themes'

const groups = {
  marvel: () => import('./render/marvel').then((m) => m.marvel),
  dc: () => import('./render/dc').then((m) => m.dc),
  anime: () => import('./render/anime').then((m) => m.anime),
}
const cache: Partial<Record<Universe, Promise<Record<string, Paint>>>> = {}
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
  'dark-vigilante': 'smoke',
  'solar-strength': 'flame',
  'speed-force': 'spark',
  'emerald-constructs': 'chip',
  'amazon-warrior': 'star',
  'ocean-king': 'bubble',
  'chaos-carnival': 'confetti',
  'cosmic-tyrant': 'stone',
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
  direction: number
}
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
  trails.clear()
  pool.length = Math.min(500, pool.length)
  window.removeEventListener('resize', fit)
  document.removeEventListener('visibilitychange', cleanup)
  surface?.remove()
  surface = undefined
  ctx = null
}
function draw(c: CanvasRenderingContext2D, p: Particle, b: Burst, t: number) {
  const size = p.size * (1 - t * 0.63)
  c.save()
  c.translate(p.x, p.y)
  c.rotate(t * p.spin)
  c.fillStyle = p.color
  c.strokeStyle = '#15111a'
  c.lineWidth = 1
  c.globalAlpha = Math.min(1, (1 - t) * 2.6)
  c.beginPath()
  switch (b.mode) {
    case 'spark':
      c.rotate(Math.atan2(p.vy, p.vx) - t * p.spin)
      c.moveTo(size, 0)
      c.lineTo(0, -1.4)
      c.lineTo(-size * 5, 0)
      c.lineTo(0, 1.4)
      break
    case 'stone':
    case 'chip':
      c.moveTo(-size, -size * 0.7)
      c.lineTo(0, -size)
      c.lineTo(size, -size * 0.35)
      c.lineTo(size * 0.55, size)
      c.lineTo(-size, size * 0.7)
      c.closePath()
      c.fill()
      c.stroke()
      c.fillStyle = '#15112488'
      c.beginPath()
      c.moveTo(-size, -size * 0.7)
      c.lineTo(0, 0)
      c.lineTo(size * 0.55, size)
      c.lineTo(-size, size * 0.7)
      break
    case 'bubble':
    case 'smoke':
      c.globalAlpha *= b.mode === 'smoke' ? 0.78 : 0.45
      c.arc(0, 0, size * (1 + t * 2), 0, Math.PI * 2)
      c.stroke()
      if (b.mode === 'bubble') {
        c.fill()
        c.fillStyle = 'white'
        c.beginPath()
        c.arc(-size * 0.4, -size * 0.4, size * 0.32, 0, 6.29)
      }
      break
    case 'ink':
      c.ellipse(0, 0, size * 0.7, size * 1.6, 0, 0, 6.29)
      break
    case 'star':
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4,
          k = size * (j % 2 ? 0.3 : 1.5)
        c.lineTo(Math.cos(a) * k, Math.sin(a) * k)
      }
      break
    case 'leaf':
    case 'flame':
      c.moveTo(0, size)
      c.bezierCurveTo(size * 2, 0, 0, -size, 0, -3 * size)
      c.quadraticCurveTo(-size * 1.9, 0, 0, size)
      break
    case 'confetti':
      c.rect(-size, -size * 0.4, 2 * size, size * 0.8)
      break
    case 'dust':
      c.rect(0, 0, size, size)
      break
  }
  c.fill()
  c.restore()
}
function tick(now: number) {
  if (!ctx || (!live.length && !trails.size)) {
    cleanup()
    return
  }
  const c = ctx,
    elapsed = Math.max(0, now - previous),
    dt = Math.min(0.04, elapsed / 1000)
  previous = now
  quality = Math.min(1, Math.max(0.27, quality + (elapsed > 26 ? -0.075 : 0.009)))
  c.clearRect(0, 0, innerWidth, innerHeight)
  for (let j = live.length - 1; j >= 0; j--) {
    const b = live[j],
      { g, s, parts } = b
    const t = Math.max(0, (now - b.start) / b.ttl)
    if (t >= 1 || g.target?.isConnected === false) {
      pool.push(...parts)
      live.splice(j, 1)
      continue
    }
    c.save()
    if (g.target) c.translate(b.scrollX - scrollX, b.scrollY - scrollY)
    const inward = g.phase === 'charge' || g.phase === 'restore'
    if (b.paint && t < 0.86) {
      c.save()
      c.translate(g.x, g.y)
      c.rotate(b.direction)
      c.globalAlpha = Math.min(s.reducedFlash ? 0.36 : 0.96, (1 - t / 0.86) * 1.4)
      if (!s.reducedFlash && s.glow > 0 && quality > 0.6) {
        c.shadowColor = s.secondary
        c.shadowBlur = s.glow * 6
      }
      const k = inward ? 1 - t : 1 - (1 - t) ** 4
      b.paint({ c, s, g, t, r: Math.max(1, k * b.radius), seed: b.seed })
      c.restore()
    }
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
  for (const [id, trail] of trails) if (!ribbon(c, trail, now, dt)) trails.delete(id)
  if (live.length || trails.size) frame = requestAnimationFrame(tick)
  else cleanup()
}
function spawn(g: Gesture, s: Settings) {
  const phase = g.phase ?? 'release'
  const trail = phase === 'trail' || phase === 'hover' || phase === 'change'
  const factor = trail ? (phase === 'change' ? 0.36 : 0.18) : phase === 'press' ? 0.42 : 1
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
  const b: Burst = {
    g,
    s,
    scrollX,
    scrollY,
    mode,
    radius,
    start: now,
    ttl: Math.max(100, s.duration * (trail ? 0.36 : phase === 'press' ? 0.44 : 1)),
    parts: [],
    seed,
    direction:
      s.power !== 'web-slinger' && s.power !== 'thunder-god' && speed > 0.15 ? Math.atan2(vy, vx) : 0,
  }
  if (!trail) {
    const registry = (cache[s.universe] ??= groups[s.universe]())
    void registry
      .then((paints) => {
        b.paint = paints[s.power]
      })
      .catch(() => {
        delete cache[s.universe]
      })
  }
  const big = phase === 'release' || phase === 'destroy'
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
  if (
    big &&
    g.target &&
    !s.reducedFlash &&
    ['cosmic-infinity', 'chaos-carnival', 'jujutsu-kaisen'].includes(s.power)
  ) {
    g.target.animate(
      [{ filter: 'drop-shadow(5px 0 #fc2263) drop-shadow(-4px 0 #0cf)' }, { filter: 'none' }],
      { duration: 230 },
    )
  }
  if (
    big &&
    s.shake &&
    g.target &&
    !g.target.querySelector('[popover], dialog') &&
    ['stone', 'flame', 'chip'].includes(mode)
  ) {
    const a = s.shake * s.intensity
    g.target.animate(
      [
        { translate: '0' },
        { translate: a + 'px -2px' },
        { translate: -a + 'px 1px' },
        { translate: a * 0.4 + 'px 0px' },
        { translate: '0' },
      ],
      { duration: 190 },
    )
  }
  if (big && g.target && ['speed-force', 'chakra', 'one-piece'].includes(s.power)) {
    g.target.animate(
      [
        { filter: 'drop-shadow(-24px 0 ' + s.primary + '66) drop-shadow(-48px 0 ' + s.secondary + '55)' },
        { filter: 'none' },
      ],
      { duration: s.duration * 0.55 },
    )
  }
  const limit = innerWidth < 600 ? 215 : 500
  const left = limit - live.reduce((n, x) => n + x.parts.length, 0)
  const count = Math.min(
    left,
    Math.round(s.particles * quality * factor * s.intensity * (trail ? 0.4 : 1) * (1 + 0.1 * (g.combo || 0))),
  )
  const rainbow = s.power === 'cosmic-infinity' || mode === 'confetti' || seed > 6.97
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.283,
      v = (radius * (0.42 + Math.random() * 1.8) * 1900) / b.ttl
    const p = pool.pop() ?? ({} as Particle)
    const incoming = phase === 'charge' || phase === 'restore'
    p.x = g.x + Math.cos(a) * (incoming ? radius : 3)
    p.y = g.y + Math.sin(a) * (incoming ? radius : 3)
    if (phase === 'destroy' && mode === 'dust') {
      p.x += (Math.random() - 0.5) * 130
      p.y += (Math.random() - 0.5) * 44
    }
    p.vx = incoming ? 0 : Math.cos(a) * v + Math.max(-4, Math.min(4, vx)) * 42
    p.vy = incoming ? 0 : Math.sin(a) * v + Math.max(-4, Math.min(4, vy)) * 42 - (s.gravity > 300 ? 100 : 0)
    p.life = 0.42 + Math.random() * 0.58
    p.spin = (Math.random() - 0.5) * 12
    p.size = (2 + Math.random() * (mode === 'smoke' ? 12 : mode === 'stone' ? 9 : 5)) * (trail ? 0.53 : 1)
    p.color = rainbow
      ? ['#ffc928', '#e3312c', '#04dc86', '#366bff', '#c248ea', '#ff9134'][i % 6]
      : mode === 'smoke' && s.universe === 'anime'
        ? '#fff'
        : i % 3
          ? s.primary
          : s.secondary
    b.parts.push(p)
  }
  if (phase === 'trail' && s.trail > 0) trails.set(s.power, pull(trails.get(s.power), g, s, now))
  if (!b.parts.length && trail && !trails.size) return
  if (live.length > 48) pool.push(...live.shift()!.parts)
  if (!trail || b.parts.length) live.push(b)
  overlay(g)
  if (!frame) {
    previous = now
    frame = requestAnimationFrame(tick)
  }
}
export function emit(gesture: Gesture, options: EffectOptions = {}) {
  if (typeof window === 'undefined' || !Number.isFinite(gesture.x) || !Number.isFinite(gesture.y)) return
  const s = resolve(options)
  sound(s, gesture)
  if (s.intensity <= 0 || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  spawn(gesture, s)
  if (s.chaos && s.chaos !== s.power)
    spawn(
      gesture,
      resolve({
        power: s.chaos,
        intensity: s.intensity * 0.75,
        reducedFlash: s.reducedFlash,
        particles: s.particles * 0.6,
        radius: s.radius * 0.9,
      }),
    )
}
