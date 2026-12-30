'use client'
import { useEffect, useRef, type PropsWithChildren, type CSSProperties, type ReactNode } from 'react'
import { GESTURE_EVENT } from './controls/shared'
import { Motif } from './motifs'
import { bump, emit, ready, unleash } from './effects'
import { moves, playMove, stopMove } from './moves'
import { spring } from './physics'
import { resolve, themes } from './themes'
import type { EffectOptions, Gesture, Settings } from './types'

const observer =
  typeof IntersectionObserver === 'undefined'
    ? null
    : new IntersectionObserver((entries) => {
        for (const entry of entries)
          (entry.target as HTMLElement).dataset.paused = String(!entry.isIntersecting)
      })

const weight = {
  marvel: { drop: 4, turn: 0.5, wide: 0.16, tall: 0.2, hold: 0 },
  dc: { drop: 9, turn: 0.12, wide: 0.05, tall: 0.09, hold: 0 },
  anime: { drop: 5, turn: 0.55, wide: 0.24, tall: 0.3, hold: 3 },
}

function respond(el: HTMLElement, s: Settings, force: number) {
  if (!s.intensity || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (el.querySelector('[popover], dialog')) {
    const glow = s.glow * s.intensity * (s.reducedFlash ? 2 : 7)
    el.animate([{ filter: `drop-shadow(0 0 ${glow}px ${s.primary})` }, { filter: 'none' }], {
      id: 'mv-spring',
      duration: s.duration * 0.65,
    })
    return
  }
  const tilt = themes[s.power].tilt
  // Marvel punches wide, DC lands heavy and barely turns, anime squashes hard on held frames.
  const { drop, turn, wide, tall, hold } = weight[s.universe]
  const frames: Keyframe[] = []
  let state = { x: 1, velocity: 1 }
  for (let i = 0; i <= 36; i++) {
    const k = state.x * Math.min(1.6, s.intensity) * force
    frames.push({
      transform: `translateY(${k * drop}px) rotate(${tilt * k * turn}deg) scale(${1 + k * wide},${1 - k * tall})`,
    })
    state = spring(state.x, state.velocity, s.stiffness, s.damping, s.duration / 36000)
  }
  if (hold)
    frames.forEach((f, i) => {
      f.transform = frames[i - (i % hold)].transform
      f.easing = 'steps(1, end)'
    })
  frames.push({ transform: 'none' })
  el.getAnimations()
    .filter((a) => a.id === 'mv-spring')
    .forEach((a) => a.cancel())
  el.animate(frames, { id: 'mv-spring', duration: s.duration })
}

/** The control a surface wraps, without the canvases and drawings around it. */
const faceOf = (root: HTMLElement) => root.firstElementChild as HTMLElement | null
const still = { hit: 0, rise: 0 }
/** Where someone types. Clicking in must do nothing but place the cursor. */
const FIELD =
  'textarea, select, [contenteditable=true], input:not([type=checkbox], [type=radio], [type=range], [type=button])'
const PARTS =
  'button, input, select, textarea, summary, a[href], [role=button], [role=slider], [tabindex="0"]'
/**
 * How much of a control may move. Only a stand-alone button leaves its place. Toggles lean, and
 * everything with several parts stays put, so the next thing to click is where it was.
 */
function reach(root: HTMLElement, from: Element): 'field' | 'free' | 'lean' | 'single' | 'part' {
  if (from.closest(FIELD)) return 'field'
  const parts = [...root.querySelectorAll(PARTS)].filter((el) => !el.closest('[data-mv-ghost]'))
  if (parts.length !== 1) return 'part'
  if (from.closest('.mv-activate, .mv-btn2, .mv-ibtn, .mv-mag-btn')) return 'free'
  return from.closest('.mv-switch, .mv-like, .mv-bm') ? 'lean' : 'single'
}
/** A press felt in place. */
function press(el: Element) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  el.animate([{ scale: 0.94 }, { scale: 1.05, offset: 0.45 }, { scale: 0.99, offset: 0.75 }, { scale: 1 }], {
    id: 'mv-spring',
    duration: 260,
    easing: 'ease-out',
  })
}
/** Plays the power's own move and returns when its blow lands. Quick repeats get a short punch instead. */
function act(root: HTMLElement, s: Settings, combo: number, lean: boolean) {
  const face = faceOf(root),
    move = moves[s.power]
  if (!face || !move || !s.intensity || matchMedia('(prefers-reduced-motion: reduce)').matches) return still
  if (combo > 1) {
    stopMove(face)
    respond(root, s, lean ? 0.6 : 1 + combo * 0.12)
    return still
  }
  return playMove(root, face, s, move, lean)
}

/** Objects that run their own physics. They say when the power goes off. */
const owns = (from: EventTarget) => !!(from as Element).closest('[data-mv-own]')
/** Controls that charge while held. Others keep their own press and hold behaviour. */
const CHARGES =
  '.mv-activate, .mv-switch, .mv-btn2, .mv-ibtn, .mv-mag-btn, .mv-like, .mv-bm, [data-mv-trigger]'
/** How long a hold takes to fill, in milliseconds. */
const FULL = 620
/** Shakes harder and harder until it is let go. */
function strain(el: HTMLElement) {
  const frames = Array.from({ length: 26 }, (_, i) => {
    const k = Math.min(1, i / 20) * 5
    return {
      translate: `${((i % 2) - 0.5) * k}px ${(((i * 7) % 3) - 1) * k * 0.5}px`,
      scale: String(1 + Math.min(1, i / 20) * 0.1),
    }
  })
  return el.animate(frames, { duration: FULL * 1.3, fill: 'forwards', id: 'mv-strain' })
}
const relax = (el: HTMLElement) =>
  el.getAnimations().forEach((a) => {
    if (a.id === 'mv-strain') a.cancel()
  })
const centre = (el: Element) => {
  const b = el.getBoundingClientRect()
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}

export interface SceneProps extends EffectOptions {
  children?: ReactNode
  className?: string
  style?: CSSProperties
  /** `hold` needs a charged press or a fast combo. `tap` answers every click. */
  trigger?: 'hold' | 'tap'
}
/**
 * Everything inside belongs to one scene, so a power used on one control reaches all the others.
 * Works with library controls and with plain HTML.
 */
export function PowerScene({ children, className, style, trigger = 'hold', ...options }: SceneProps) {
  const started = useRef(0)
  return (
    <div
      className={className}
      style={style}
      data-mv-scene={trigger}
      onPointerDown={() => {
        started.current = performance.now()
      }}
      onClick={(e) => {
        const el = (e.target as Element).closest('button, [data-mv-trigger]')
        // Library controls report to the scene themselves.
        if (!el || el.closest('.mv-root')) return
        const held = e.detail && started.current ? performance.now() - started.current : 0
        if (trigger === 'tap' || held > FULL) void unleash(e.currentTarget, options, centre(el))
        else bump(e.currentTarget, options, centre(el))
      }}
    >
      {children}
    </div>
  )
}

export function PowerSurface({ children, options = {} }: PropsWithChildren<{ options?: EffectOptions }>) {
  const root = useRef<HTMLDivElement>(null)
  const s = resolve(options)
  const latest = useRef(s)
  useEffect(() => {
    latest.current = s
  })
  const gesture = useRef({
    time: 0,
    started: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    last: 0,
    combo: 0,
    trail: 0,
    timer: 0,
  })
  useEffect(() => {
    const el = root.current!
    observer?.observe(el)
    const fx = (event: Event) => {
      const g = (event as CustomEvent<Gesture>).detail,
        scene = g.finale && latest.current.intensity ? el.closest<HTMLElement>('[data-mv-scene]') : null
      if (scene && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        void unleash(scene, latest.current, g)
      else emit(g, latest.current)
    }
    el.addEventListener(GESTURE_EVENT, fx)
    const g = gesture.current
    return () => {
      el.removeEventListener(GESTURE_EVENT, fx)
      observer?.unobserve(el)
      window.clearTimeout(g.timer)
    }
  }, [])
  const g = gesture.current,
    away = useRef<HTMLElement | null>(null)
  function send(
    phase: Gesture['phase'],
    x: number,
    y: number,
    held = 0,
    box?: Gesture['box'],
    rise = 0,
    calm = false,
  ) {
    const target = root.current!
    emit({ phase, x, y, vx: g.vx, vy: g.vy, combo: g.combo, held, box, rise, calm, target }, s)
  }
  function end(x: number, y: number, from: EventTarget) {
    if (owns(from)) return
    const now = performance.now()
    clearTimeout(g.timer)
    g.combo = now - g.last < 430 ? Math.min(5, g.combo + 1) : 1
    g.last = now
    // A button-sized control is hit dead centre. Anything larger is hit where it was touched.
    const hit = (from as Element).closest('button, [role=button], [role=switch]'),
      b = hit?.getBoundingClientRect(),
      held = g.started ? now - g.started : 0
    const scene = root.current!.closest<HTMLElement>('[data-mv-scene]')
    relax(root.current!)
    if (scene && hit) {
      const charged =
        hit.matches(CHARGES) && (scene.dataset.mvScene === 'tap' || held > FULL || g.combo === 5)
      if (charged) {
        g.started = g.combo = 0
        g.last = now
        respond(root.current!, s, 1.4)
        void unleash(scene, s, centre(hit))
        return
      }
      if (hit.matches(CHARGES)) bump(scene, s, centre(hit), 1 + g.combo * 0.35)
    }
    const kind = reach(root.current!, from as Element)
    if (kind === 'field') {
      g.started = 0
      return
    }
    const part = kind === 'part'
    let lag = 0,
      rise = 0
    // The burst waits for the blow, so the wind-up is felt before anything flies.
    if (kind === 'free' || kind === 'lean')
      ({ hit: lag, rise } = act(root.current!, s, g.combo, kind === 'lean'))
    else if (hit && s.intensity) press(hit)
    else respond(root.current!, s, 0.2)
    const blow = () => {
      if (!root.current) return
      if (b && b.width < 250 && b.height < 110)
        send('release', b.x + b.width / 2, b.y + b.height / 2, held, [b.width, b.height], rise, part)
      else send('release', x, y, held, undefined, 0, part)
    }
    if (lag > 0) window.setTimeout(blow, lag)
    else blow()
    g.started = 0
  }
  const style = {
    '--mv-primary': s.primary,
    '--mv-secondary': s.secondary,
    '--mv-duration': s.duration + 'ms',
    '--mv-rounding': s.rounding + 'px',
    '--mv-glow': s.glow * s.intensity,
    '--mv-intensity': s.intensity,
    '--mv-size': s.size,
    '--mv-tilt': themes[s.power].tilt + 'deg',
  } as CSSProperties
  return (
    <div
      ref={root}
      className="mv-root"
      data-reduced-flash={s.reducedFlash}
      data-power={s.power}
      data-universe={s.universe}
      data-off={s.intensity === 0}
      style={style}
      onPointerEnter={(e) => {
        if (s.intensity) ready(s)
        if (e.pointerType === 'mouse') {
          g.time = g.vx = g.vy = 0
          send('hover', e.clientX, e.clientY)
        }
      }}
      onPointerMove={(e) => {
        const now = performance.now(),
          dt = Math.max(1, now - g.time)
        g.vx = dt > 100 ? 0 : (e.clientX - g.x) / dt
        g.vy = dt > 100 ? 0 : (e.clientY - g.y) / dt
        g.x = e.clientX
        g.y = e.clientY
        g.time = now
        if (s.trail && now - g.trail > Math.max(18, 180 / s.trail)) {
          send('trail', g.x, g.y)
          g.trail = now
        }
      }}
      onPointerDownCapture={(e) => {
        if (e.button !== 0 || owns(e.target) || (e.target as Element).closest(':disabled')) return
        // A control that is mid-move comes straight back when it is pressed again.
        const { clientX: x, clientY: y } = e
        const face = faceOf(root.current!)
        away.current = null
        if (face && stopMove(face) && !(e.target as Element).closest(PARTS)) {
          // The press fell on the spot the button had left. It counts if the button is there at rest.
          const button = root.current!.querySelector<HTMLElement>(CHARGES)
          const b = button?.getBoundingClientRect()
          if (b && x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) away.current = button
        }
        g.started = performance.now()
        send('press', x, y)
        clearTimeout(g.timer)
        const el = root.current!
        g.timer = window.setTimeout(() => {
          send('charge', x, y, 260)
          if (s.intensity && el.closest('[data-mv-scene]') && (e.target as Element).closest(CHARGES))
            if (!matchMedia('(prefers-reduced-motion: reduce)').matches) strain(el)
        }, 220)
      }}
      onPointerUpCapture={(e) => {
        if (g.started) end(e.clientX, e.clientY, e.target)
      }}
      onPointerCancel={() => {
        clearTimeout(g.timer)
        relax(root.current!)
        g.started = 0
      }}
      onPointerLeave={() => {
        clearTimeout(g.timer)
        relax(root.current!)
        g.started = 0
      }}
      onClickCapture={(e) => {
        const missed = away.current
        away.current = null
        if (missed && !(e.target as Element).closest(PARTS)) {
          missed.click()
          return
        }
        if (e.detail === 0 && performance.now() - g.last > 50) {
          const b = (e.target as Element).getBoundingClientRect()
          end(b.x + b.width / 2, b.y + b.height / 2, e.target)
        }
      }}
      onKeyDownCapture={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          g.vx = 0
          g.vy = 0
        }
      }}
      onChangeCapture={(e) => {
        if (owns(e.target)) return
        const el = e.target as HTMLInputElement
        const rect = el.getBoundingClientRect()
        const t =
          el.type === 'range'
            ? (el.valueAsNumber - Number(el.min || 0)) / (Number(el.max || 100) - Number(el.min || 0))
            : 0.5
        send('change', rect.x + t * rect.width, rect.y + rect.height / 2)
      }}
    >
      {children}
      <svg aria-hidden="true" className="mv-motif" viewBox="-110 -55 220 110">
        <Motif power={s.power} />
      </svg>
    </div>
  )
}
