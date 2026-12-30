import { useCallback, useLayoutEffect, useRef, type PointerEvent, type RefObject } from 'react'
import { cue, type Cue } from '../audio'
import { emit, useReducedMotion } from '../controls/shared'
import type { EffectOptions, Gesture, Settings } from '../types'

/** One physics step. Fixed, so a 60 Hz and a 144 Hz screen feel the same. */
export const DT = 1 / 240

export class Spring {
  v = 0
  to: number
  constructor(
    public x = 0,
    public k = 300,
    public c = 22,
  ) {
    this.to = x
  }
  /** Moves on by one step and says whether it is still moving. */
  step() {
    this.v += ((this.to - this.x) * this.k - this.v * this.c) * DT
    this.x += this.v * DT
    if (Math.abs(this.to - this.x) > 0.01 || Math.abs(this.v) > 0.08) return true
    this.x = this.to
    this.v = 0
    return false
  }
  jump(x: number) {
    this.x = this.to = x
    this.v = 0
  }
}

/**
 * Runs `step` until it says nothing moves any more, then sleeps until the returned function is
 * called. With reduced motion, or intensity 0, it goes straight to where everything would end up.
 */
export function useSim(options: EffectOptions | undefined, step: () => boolean, paint: () => void) {
  const reduced = useReducedMotion()
  const live = useRef({ step, paint, quiet: false })
  live.current = { step, paint, quiet: reduced || options?.intensity === 0 }
  const frame = useRef(0)
  const wake = useCallback(() => {
    if (frame.current) return
    if (live.current.quiet) {
      for (let i = 0; i < 2400 && live.current.step(); i++);
      live.current.paint()
      return
    }
    let last = performance.now(),
      left = 0
    const tick = (now: number) => {
      left += Math.min(0.05, (now - last) / 1000)
      last = now
      let busy = true
      while (left >= DT && busy) {
        busy = live.current.step()
        left -= DT
      }
      live.current.paint()
      frame.current = busy ? requestAnimationFrame(tick) : 0
    }
    frame.current = requestAnimationFrame(tick)
  }, [])
  useLayoutEffect(() => {
    live.current.paint()
    return () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
    }
  }, [])
  return wake
}

/** Moving parts are written straight to the page, so React does not render on every frame. */
export function useParts() {
  const found = useRef<Record<string, SVGElement | null>>({})
  return useRef({
    ref: (name: string) => (el: SVGElement | null) => {
      found.current[name] = el
    },
    set(name: string, attributes: Record<string, string | number>) {
      const el = found.current[name]
      if (el) for (const [k, v] of Object.entries(attributes)) el.setAttribute(k, String(v))
    },
    text(name: string, value: string | number) {
      const el = found.current[name]
      if (el && el.textContent !== String(value)) el.textContent = String(value)
    },
  }).current
}

export interface Pull {
  x: number
  y: number
  /** Where the hand went down. */
  x0: number
  y0: number
}
export function local(svg: SVGSVGElement, clientX: number, clientY: number) {
  const m = svg.getScreenCTM()
  return m ? new DOMPoint(clientX, clientY).matrixTransform(m.inverse()) : new DOMPoint()
}
/** Follows one finger or mouse in the drawing's own units. Escape lets go without an answer. */
export function usePull(
  svg: RefObject<SVGSVGElement | null>,
  on: {
    start?: (p: Pull) => void
    move: (p: Pull) => void
    end: (p: Pull, end: 'tap' | 'drop' | 'cancel') => void
  },
) {
  const live = useRef(on)
  live.current = on
  const held = useRef<(Pull & { id: number; far: boolean; stop: () => void }) | null>(null)
  const finish = useCallback((how?: 'cancel') => {
    const p = held.current
    if (!p) return
    held.current = null
    p.stop()
    live.current.end(p, how ?? (p.far ? 'drop' : 'tap'))
  }, [])
  useLayoutEffect(() => () => held.current?.stop(), [])
  return {
    onPointerDown(e: PointerEvent<SVGElement>) {
      if (e.button !== 0 || held.current || !svg.current) return
      const { x, y } = local(svg.current, e.clientX, e.clientY)
      const escape = (k: KeyboardEvent) => {
        if (k.key === 'Escape') finish('cancel')
      }
      window.addEventListener('keydown', escape)
      held.current = {
        x,
        y,
        x0: x,
        y0: y,
        id: e.pointerId,
        far: false,
        stop: () => window.removeEventListener('keydown', escape),
      }
      e.currentTarget.setPointerCapture(e.pointerId)
      live.current.start?.(held.current)
    },
    onPointerMove(e: PointerEvent<SVGElement>) {
      const p = held.current
      if (!p || e.pointerId !== p.id || !svg.current) return
      const { x, y } = local(svg.current, e.clientX, e.clientY)
      p.x = x
      p.y = y
      if (Math.hypot(x - p.x0, y - p.y0) > 5) p.far = true
      if (p.far) live.current.move(p)
    },
    onPointerUp: () => finish(),
    onPointerCancel: () => finish('cancel'),
  }
}

/** Sounds and bursts of one object. */
export function useImpact(
  options: EffectOptions | undefined,
  host: RefObject<HTMLElement | null>,
  svg: RefObject<SVGSVGElement | null>,
) {
  const live = useRef(options)
  live.current = options
  return useRef({
    sound(name: Cue, gain = 1, rate = 1) {
      if (live.current) cue(live.current as Settings, name, gain, rate)
    },
    /** Sets off the chosen power at a point of the drawing. */
    hit(x: number, y: number, extra: Partial<Gesture> = {}) {
      const m = svg.current?.getScreenCTM()
      if (!m) return
      const at = new DOMPoint(x, y).matrixTransform(m)
      emit(host.current, 'release', { x: at.x, y: at.y, ...extra })
    },
  }).current
}
/** Enter and Space press a part of a drawing, as they would a button. */
export const pressKey = (press: () => void) => (e: { key: string; preventDefault: () => void }) => {
  if (e.key !== 'Enter' && e.key !== ' ') return
  e.preventDefault()
  press()
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
