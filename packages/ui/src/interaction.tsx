'use client'
import { useEffect, useRef, type PropsWithChildren, type CSSProperties } from 'react'
import { GESTURE_EVENT } from './controls/shared'
import { Motif } from './motifs'
import { emit } from './effects'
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

function respond(el: HTMLElement, s: Settings, force: number) {
  if (!s.intensity || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (el.querySelector('[popover], dialog')) {
    const glow = s.glow * s.intensity * (s.reducedFlash ? 2 : 7)
    el.animate([{ filter: `drop-shadow(0 0 ${glow}px ${s.primary})` }, { filter: 'none' }], {
      duration: s.duration * 0.65,
    })
    return
  }
  const tilt = themes[s.power].tilt
  const frames: Keyframe[] = []
  let state = { x: 1, velocity: 1 }
  for (let i = 0; i <= 36; i++) {
    const k = state.x * Math.min(1.6, s.intensity) * force
    frames.push({
      transform: `translateY(${k * 4}px) rotate(${tilt * k * 0.5}deg) scale(${1 + k * 0.15},${1 - k * 0.2})`,
    })
    state = spring(state.x, state.velocity, s.stiffness, s.damping, s.duration / 36000)
  }
  frames.push({ transform: 'none' })
  el.getAnimations()
    .filter((a) => a.id === 'mv-spring')
    .forEach((a) => a.cancel())
  el.animate(frames, { id: 'mv-spring', duration: s.duration })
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
    const fx = (event: Event) => emit((event as CustomEvent<Gesture>).detail, latest.current)
    el.addEventListener(GESTURE_EVENT, fx)
    const g = gesture.current
    return () => {
      el.removeEventListener(GESTURE_EVENT, fx)
      observer?.unobserve(el)
      window.clearTimeout(g.timer)
    }
  }, [])
  const g = gesture.current
  function send(phase: Gesture['phase'], x: number, y: number, held = 0) {
    emit({ phase, x, y, vx: g.vx, vy: g.vy, combo: g.combo, held, target: root.current! }, s)
  }
  function end(x: number, y: number) {
    const now = performance.now()
    clearTimeout(g.timer)
    g.combo = now - g.last < 430 ? Math.min(5, g.combo + 1) : 1
    g.last = now
    send('release', x, y, g.started ? now - g.started : 0)
    g.started = 0
    respond(root.current!, s, 1 + g.combo * 0.075)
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
        if (e.button !== 0 || (e.target as Element).closest(':disabled')) return
        const { clientX: x, clientY: y } = e
        g.started = performance.now()
        send('press', x, y)
        clearTimeout(g.timer)
        g.timer = window.setTimeout(() => send('charge', x, y, 260), 260)
      }}
      onPointerUpCapture={(e) => {
        if (g.started) end(e.clientX, e.clientY)
      }}
      onPointerCancel={() => {
        clearTimeout(g.timer)
        g.started = 0
      }}
      onPointerLeave={() => {
        clearTimeout(g.timer)
        g.started = 0
      }}
      onClickCapture={(e) => {
        if (e.detail === 0 && performance.now() - g.last > 50) {
          const b = (e.target as Element).getBoundingClientRect()
          end(b.x + b.width / 2, b.y + b.height / 2)
        }
      }}
      onKeyDownCapture={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          g.vx = 0
          g.vy = 0
        }
      }}
      onChangeCapture={(e) => {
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
