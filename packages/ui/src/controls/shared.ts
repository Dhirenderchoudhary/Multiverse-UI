import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type RefObject,
} from 'react'
import { specs } from '../powers'
import type { Fx } from '../powers/spec'
import type { EffectOptions, Gesture } from '../types'

export type { Fx }

export interface ControlProps {
  options?: EffectOptions
}

export const fxOf = (o?: EffectOptions): Fx => (o?.power && specs[o.power]?.impact) || 'shatter'

export const GESTURE_EVENT = 'mv-gesture'
export function emit(
  el: Element | null | undefined,
  phase: NonNullable<Gesture['phase']>,
  extra: Partial<Gesture> = {},
) {
  if (!(el instanceof HTMLElement)) return
  const r = el.getBoundingClientRect()
  el.dispatchEvent(
    new CustomEvent<Gesture>(GESTURE_EVENT, {
      bubbles: true,
      detail: { x: r.left + r.width / 2, y: r.top + r.height / 2, phase, target: el, ...extra },
    }),
  )
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')
export const vars = (o: Record<string, string | number | undefined>) => o as CSSProperties

export function useControllable<T>(value: T | undefined, initial: T, onChange?: (v: T) => void) {
  const [inner, setInner] = useState(initial)
  const controlled = value !== undefined
  const set = useCallback(
    (v: T) => {
      if (!controlled) setInner(v)
      onChange?.(v)
    },
    [controlled, onChange],
  )
  return [controlled ? value : inner, set] as const
}

export function useLive<T extends Element>() {
  const ref = useRef<T>(null)
  const [live, setLive] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let seen = true
    const sync = () => setLive(seen && !document.hidden)
    const io = new IntersectionObserver(([e]) => {
      seen = !!e?.isIntersecting
      sync()
    })
    io.observe(el)
    document.addEventListener('visibilitychange', sync)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  return [ref, live] as const
}

const REDUCE = '(prefers-reduced-motion: reduce)'
const onReduce = (f: () => void) => {
  const m = matchMedia(REDUCE)
  m.addEventListener('change', f)
  return () => m.removeEventListener('change', f)
}
export const useReducedMotion = () =>
  useSyncExternalStore(
    onReduce,
    () => matchMedia(REDUCE).matches,
    () => false,
  )

export function useAnchor() {
  const id = 'mv' + useId().replace(/[^\w-]/g, '')
  useLayoutEffect(() => {
    const panel = document.getElementById(id)
    const anchor = panel?.parentElement?.querySelector<HTMLElement>('.mv-anchor')
    if (!panel || !anchor) return
    const position = () => {
      const rect = anchor.getBoundingClientRect()
      const height = panel.offsetHeight,
        width = panel.offsetWidth
      const below = innerHeight - rect.bottom
      const top =
        rect.top > height + 16 && (anchor.parentElement?.dataset.side === 'top' || below < height + 16)
          ? rect.top - height - 8
          : rect.bottom + 8
      panel.style.left = clamp(rect.left + (rect.width - width) / 2, 8, innerWidth - width - 8) + 'px'
      panel.style.top = clamp(top, 8, innerHeight - height - 8) + 'px'
    }
    const resize = new ResizeObserver(position)
    const detach = () => {
      resize.disconnect()
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
    }
    const toggle = () => {
      if (!panel.matches(':popover-open')) return detach()
      position()
      resize.observe(panel)
      window.addEventListener('resize', position)
      window.addEventListener('scroll', position, true)
    }
    panel.addEventListener('toggle', toggle)
    return () => {
      detach()
      panel.removeEventListener('toggle', toggle)
    }
  }, [id])
  return id
}

export function usePopoverOpen(ref: RefObject<HTMLElement | null>, onChange?: (open: boolean) => void) {
  const [open, setOpen] = useState(false)
  const cb = useRef(onChange)
  cb.current = onChange
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const f = (e: Event) => {
      const o = (e as ToggleEvent).newState === 'open'
      setOpen(o)
      cb.current?.(o)
    }
    el.addEventListener('toggle', f)
    return () => el.removeEventListener('toggle', f)
  }, [ref])
  return open
}

export function useShown(ref: RefObject<HTMLElement | null>, open: boolean) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el?.isConnected) return
    const shown = el.matches(':popover-open')
    if (open && !shown) el.showPopover()
    if (!open && shown) el.hidePopover()
  }, [ref, open])
}

export function useDialog(ref: RefObject<HTMLDialogElement | null>, open: boolean) {
  useLayoutEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [ref, open])
}

export function roving(
  key: string,
  i: number,
  n: number,
  prev = 'ArrowUp',
  next = 'ArrowDown',
  ends = true,
): number | null {
  if (key === next) return (i + 1) % n
  if (key === prev) return (i - 1 + n) % n
  if (ends && key === 'Home') return 0
  if (ends && key === 'End') return n - 1
  return null
}
