import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import {
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  Download,
  Heart,
  Image,
  Link,
  Mail,
  Plus,
  Power,
  Send,
  Share2,
  Sparkles,
  Swords,
  Trash,
  UserCheck,
  UserPlus,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { spring } from '../physics'
import {
  clamp,
  emit,
  fxOf,
  roving,
  useAnchor,
  useControllable,
  usePopoverOpen,
  useReducedMotion,
  vars,
  type ControlProps,
  type Fx,
} from './shared'

type Click = (e: MouseEvent<HTMLButtonElement>) => void

export function SecondaryButton({
  label = 'Secondary',
  icon: Icon = ArrowRight,
  disabled,
  onClick,
}: ControlProps & { label?: string; icon?: LucideIcon | null; disabled?: boolean; onClick?: Click }) {
  return (
    <button type="button" className="mv-c mv-btn2" disabled={disabled} onClick={onClick}>
      <span>{label}</span>
      {Icon && <Icon className="mv-btn2-ico" aria-hidden />}
    </button>
  )
}

export function IconButton({
  icon: Icon = Zap,
  label = 'Power up',
  onClick,
}: ControlProps & { icon?: LucideIcon; label?: string; onClick?: Click }) {
  const [pops, setPops] = useState(0)
  return (
    <button
      type="button"
      className="mv-c mv-ibtn"
      aria-label={label}
      title={label}
      onClick={(e) => {
        setPops(pops + 1)
        onClick?.(e)
      }}
    >
      {pops > 0 && <span key={pops} className="mv-ibtn-burst" aria-hidden />}
      <Icon key={`i${pops}`} className="mv-ibtn-ico" aria-hidden />
    </button>
  )
}

export interface FabAction {
  id: string
  label: string
  icon: LucideIcon
}
const FAB_ACTIONS: readonly FabAction[] = [
  { id: 'photo', label: 'Photo', icon: Image },
  { id: 'link', label: 'Link', icon: Link },
  { id: 'idea', label: 'Idea', icon: Sparkles },
]

export function FloatingActionButton({
  label = 'Create',
  actions = FAB_ACTIONS,
  onSelect,
}: ControlProps & { label?: string; actions?: readonly FabAction[]; onSelect?: (a: FabAction) => void }) {
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null),
    main = useRef<HTMLButtonElement>(null)
  const id = useId()
  const items = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])]
  const show = (at: number) => {
    setOpen(true)
    requestAnimationFrame(() => items().at(at)?.focus())
  }
  const close = () => {
    setOpen(false)
    main.current?.focus()
  }
  return (
    <div
      className="mv-c mv-fab"
      data-open={open || undefined}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.preventDefault()
          close()
          return
        }
        if (e.target === main.current && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
          e.preventDefault()
          show(e.key === 'ArrowUp' ? -1 : 0)
          return
        }
        const list = items(),
          i = list.indexOf(e.target as HTMLElement),
          n = i < 0 ? null : roving(e.key, i, list.length)
        if (n !== null) {
          e.preventDefault()
          list[n]?.focus()
        }
      }}
      onBlur={(e) => {
        if (open && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <div ref={menu} id={id} role="menu" aria-label={label} className="mv-fab-menu">
        {actions.map((a, i) => (
          <button
            key={a.id}
            type="button"
            role="menuitem"
            tabIndex={-1}
            className="mv-fab-item"
            style={vars({ '--i': i, '--n': actions.length })}
            onClick={() => {
              onSelect?.(a)
              emit(main.current, 'change')
              close()
            }}
          >
            <a.icon aria-hidden />
            <span className="mv-fab-tag">{a.label}</span>
          </button>
        ))}
      </div>
      <button
        ref={main}
        type="button"
        className="mv-fab-main"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        onClick={(e) => {
          if (open) setOpen(false)
          else if (e.detail === 0) show(0)
          else setOpen(true)
        }}
      >
        <Plus aria-hidden />
      </button>
    </div>
  )
}

export function HoldButton({
  label = 'Hold to launch',
  doneLabel = 'Launched!',
  holdMs = 1200,
  resetMs = 1600,
  onProgress,
  onComplete,
}: ControlProps & {
  label?: string
  doneLabel?: string
  holdMs?: number
  resetMs?: number
  onProgress?: (p: number) => void
  onComplete?: () => void
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const [p, setP] = useState(0)
  const [done, setDone] = useState(false)
  const s = useRef({ held: false, key: false, p: 0, t: 0, raf: 0 })
  useEffect(() => () => cancelAnimationFrame(s.current.raf), [])
  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => {
      s.current.p = 0
      setP(0)
      setDone(false)
    }, resetMs)
    return () => clearTimeout(t)
  }, [done, resetMs])
  const finish = () => {
    const st = s.current
    st.held = false
    st.p = 1
    setP(1)
    setDone(true)
    emit(ref.current, 'release', { held: 1 })
    onComplete?.()
  }
  const tick = (t: number) => {
    const st = s.current,
      prev = st.p
    st.p = clamp(st.p + ((st.held ? 1 : -2) * (t - st.t)) / holdMs, 0, 1)
    st.t = t
    if (st.held && Math.floor(st.p * 4) > Math.floor(prev * 4)) emit(ref.current, 'charge', { held: st.p })
    setP(st.p)
    onProgress?.(st.p)
    if (st.p >= 1) finish()
    else if (st.held || st.p > 0) st.raf = requestAnimationFrame(tick)
  }
  const start = () => {
    const st = s.current
    if (done || st.held) return
    st.held = true
    st.t = performance.now()
    emit(ref.current, 'charge', { held: st.p })
    cancelAnimationFrame(st.raf)
    st.raf = requestAnimationFrame(tick)
  }
  const stop = () => {
    const st = s.current
    if (!st.held) return
    st.held = false
    emit(ref.current, 'release', { held: st.p })
  }
  return (
    <button
      ref={ref}
      type="button"
      className="mv-c mv-hold"
      data-done={done || undefined}
      data-held={(p > 0 && !done) || undefined}
      style={vars({ '--p': p })}
      onPointerDown={(e) => {
        if (e.button) return
        e.currentTarget.setPointerCapture(e.pointerId)
        start()
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          s.current.key = true
          start()
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          stop()
          setTimeout(() => {
            s.current.key = false
          })
        }
      }}
      onClick={(e) => {
        if (e.detail === 0 && !s.current.key && !done) finish()
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="mv-hold-fill" aria-hidden />
      <span className="mv-hold-label">{done ? doneLabel : label}</span>
      <svg className="mv-hold-ring" viewBox="0 0 24 24" aria-hidden>
        <circle cx="12" cy="12" r="9" pathLength={1} />
        <circle cx="12" cy="12" r="9" pathLength={1} />
      </svg>
    </button>
  )
}

interface Shard {
  clip: string
  dx: number
  dy: number
  r: number
  d: number
}
const RIM: [number, number][] = [
  [0, 0],
  [38, 0],
  [100, 0],
  [100, 55],
  [100, 100],
  [62, 100],
  [0, 100],
  [0, 45],
]
function shatter(fx: Fx, particles = 40): Shard[] {
  if (fx === 'slash')
    return [
      { clip: 'polygon(0 0,100% 0,100% 28%,0 72%)', dx: -18, dy: -30, r: -9, d: 0.12 },
      { clip: 'polygon(0 72%,100% 28%,100% 100%,0 100%)', dx: 18, dy: 36, r: 7, d: 0.12 },
    ]
  if (fx === 'zap') return [{ clip: 'inset(0)', dx: 0, dy: 0, r: 0, d: 0 }]
  if (fx === 'shatter')
    return RIM.map(([ax, ay], i) => {
      const [bx, by] = RIM[(i + 1) % RIM.length]!,
        mx = (ax + bx) / 2 - 55,
        my = (ay + by) / 2 - 48
      return {
        clip: `polygon(55% 48%,${ax}% ${ay}%,${bx}% ${by}%)`,
        dx: mx * 1.4,
        dy: my * 0.9,
        r: mx * 0.6 - my * 0.4,
        d: Math.random() * 0.08,
      }
    })
  const n = clamp(Math.round(particles), 12, 96),
    cols = Math.round(Math.sqrt(n * 3)),
    rows = Math.max(2, Math.round(n / cols)),
    out: Shard[] = []
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++) {
      const l = (c / cols) * 100,
        t = (r / rows) * 100
      out.push({
        clip: `inset(${t}% ${100 - l - 100 / cols}% ${100 - t - 100 / rows}% ${l}%)`,
        dx: 30 + Math.random() * 60,
        dy: -10 - Math.random() * 46,
        r: Math.random() * 120 - 60,
        d: (c / cols) * 0.55 + Math.random() * 0.1,
      })
    }
  return out
}

export function DestructiveButton({
  label = 'Delete',
  confirmLabel = 'Really?',
  goneLabel = 'Deleted',
  undoLabel = 'Undo',
  confirm = true,
  armMs = 3000,
  onDelete,
  onUndo,
  options,
}: ControlProps & {
  label?: string
  confirmLabel?: string
  goneLabel?: string
  undoLabel?: string
  confirm?: boolean
  armMs?: number
  onDelete?: () => void
  onUndo?: () => void
}) {
  const [state, setState] = useState<'idle' | 'armed' | 'gone'>('idle')
  const [shards, setShards] = useState<Shard[]>([])
  const btn = useRef<HTMLButtonElement>(null),
    undo = useRef<HTMLButtonElement>(null),
    refocus = useRef(false)
  const fx = fxOf(options)
  useEffect(() => {
    if (state !== 'armed') return
    const t = setTimeout(() => setState('idle'), armMs)
    return () => clearTimeout(t)
  }, [state, armMs])
  useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    ;(state === 'gone' ? undo : btn).current?.focus()
  }, [state])
  const face = (
    <span className="mv-del-face">
      <Trash aria-hidden />
      {state === 'armed' ? confirmLabel : label}
    </span>
  )
  return (
    <div className="mv-c mv-del" data-state={state} data-mv-fx={fx} style={vars({ '--arm': `${armMs}ms` })}>
      <button
        ref={btn}
        type="button"
        className="mv-del-btn"
        inert={state === 'gone'}
        onClick={() => {
          if (confirm && state === 'idle') {
            setState('armed')
            emit(btn.current, 'charge', { held: 0.5 })
            return
          }
          emit(btn.current, 'destroy')
          setShards(shatter(fx, options?.particles))
          refocus.current = true
          setState('gone')
          onDelete?.()
        }}
      >
        {face}
      </button>
      {state === 'gone' && (
        <>
          <span className="mv-del-shards" aria-hidden>
            {shards.map((s, i) => (
              <span
                key={i}
                className="mv-del-shard"
                style={{
                  clipPath: s.clip,
                  ...vars({ '--dx': `${s.dx}px`, '--dy': `${s.dy}px`, '--r': `${s.r}deg`, '--d': s.d }),
                }}
              >
                {face}
              </span>
            ))}
            {fx === 'slash' && <span className="mv-del-streak" />}
          </span>
          <button
            ref={undo}
            type="button"
            className="mv-del-undo"
            onClick={() => {
              refocus.current = true
              setState('idle')
              emit(btn.current, 'restore')
              onUndo?.()
            }}
          >
            <Check aria-hidden />
            <span>{goneLabel}</span>
            <u>{undoLabel}</u>
          </button>
        </>
      )}
      <span role="status" className="mv-sr">
        {state === 'armed' ? `Press again to ${label.toLowerCase()}` : state === 'gone' ? goneLabel : ''}
      </span>
    </div>
  )
}

export function MagneticButton({
  label = 'Magnetic',
  strength = 0.4,
  radius = 120,
  onClick,
}: ControlProps & { label?: string; strength?: number; radius?: number; onClick?: Click }) {
  const btn = useRef<HTMLButtonElement>(null)
  const [near, setNear] = useState(false)
  const reduced = useReducedMotion()
  const pull = (dx: number, dy: number) => {
    btn.current?.style.setProperty('--mx', `${dx}px`)
    btn.current?.style.setProperty('--my', `${dy}px`)
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const b = btn.current
    if (!b || reduced || e.pointerType !== 'mouse') return
    const r = b.getBoundingClientRect(),
      dx = e.clientX - (r.left + r.width / 2),
      dy = e.clientY - (r.top + r.height / 2),
      hit = Math.hypot(dx, dy) < radius
    setNear(hit)
    pull(hit ? dx * strength : 0, hit ? dy * strength : 0)
  }
  return (
    <div
      className="mv-c mv-mag"
      data-near={near || undefined}
      onPointerMove={move}
      onPointerLeave={() => {
        setNear(false)
        pull(0, 0)
      }}
    >
      <span className="mv-mag-field" aria-hidden />
      <button ref={btn} type="button" className="mv-mag-btn" onClick={onClick}>
        <span>{label}</span>
      </button>
    </div>
  )
}

export function ElasticButton({
  label = 'Boing!',
  onClick,
  options,
}: ControlProps & { label?: string; onClick?: Click }) {
  const ref = useRef<HTMLButtonElement>(null)
  const s = useRef({ x: 0, v: 0, raf: 0, down: false })
  const reduced = useReducedMotion()
  useEffect(() => () => cancelAnimationFrame(s.current.raf), [])
  const set = (x: number) => ref.current?.style.setProperty('--sq', x.toFixed(4))
  const press = () => {
    const st = s.current
    if (reduced || st.down) return
    st.down = true
    cancelAnimationFrame(st.raf)
    st.x = 1
    st.v = 0
    set(1)
  }
  const release = () => {
    const st = s.current
    if (!st.down) return
    st.down = false
    const k = options?.stiffness ?? 380,
      c = options?.damping ?? 9
    let last = performance.now()
    const tick = (t: number) => {
      const r = spring(st.x, st.v, k, c, Math.min(0.05, (t - last) / 1000))
      last = t
      st.x = r.x
      st.v = r.velocity
      const moving = Math.abs(st.x) > 1e-3 || Math.abs(st.v) > 1e-2
      set(moving ? st.x : 0)
      if (moving) st.raf = requestAnimationFrame(tick)
    }
    st.raf = requestAnimationFrame(tick)
  }
  return (
    <button
      ref={ref}
      type="button"
      className="mv-c mv-elastic"
      onClick={onClick}
      onPointerDown={(e) => {
        if (!e.button) press()
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) press()
      }}
      onKeyUp={release}
    >
      <span>{label}</span>
    </button>
  )
}

export function DoubleClickPowerButton({
  label = 'Power',
  windowMs = 400,
  on,
  defaultOn = false,
  onChange,
}: ControlProps & {
  label?: string
  windowMs?: number
  on?: boolean
  defaultOn?: boolean
  onChange?: (on: boolean) => void
}) {
  const [isOn, setOn] = useControllable(on, defaultOn, onChange)
  const [primed, setPrimed] = useState(false)
  const last = useRef(0),
    timer = useRef(0),
    ref = useRef<HTMLButtonElement>(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <div className="mv-c mv-dbl" data-on={isOn || undefined} data-primed={primed || undefined}>
      <button
        ref={ref}
        type="button"
        className="mv-dbl-btn"
        aria-pressed={isOn}
        aria-label={`${label}: press twice quickly`}
        onClick={() => {
          const now = performance.now()
          clearTimeout(timer.current)
          if (now - last.current <= windowMs) {
            last.current = 0
            setPrimed(false)
            setOn(!isOn)
            emit(ref.current, 'change', { combo: 2 })
            return
          }
          last.current = now
          setPrimed(true)
          timer.current = window.setTimeout(() => setPrimed(false), windowMs)
        }}
      >
        <span className="mv-dbl-leds" aria-hidden>
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} style={vars({ '--i': i })} />
          ))}
        </span>
        <Power className="mv-dbl-ico" aria-hidden />
      </button>
      <span className="mv-dbl-tag" aria-hidden>
        {primed ? 'Again!' : isOn ? 'On' : 'Off'}
      </span>
    </div>
  )
}

const TIERS = [
  [20, 'Ultra'],
  [10, 'Super'],
  [5, 'Great'],
  [2, 'Combo'],
] as const
export function ComboAttackButton({
  label = 'Attack!',
  windowMs = 700,
  onHit,
  onFinish,
}: ControlProps & {
  label?: string
  windowMs?: number
  onHit?: (combo: number) => void
  onFinish?: (combo: number) => void
}) {
  const [combo, setCombo] = useState(0)
  const [best, setBest] = useState(0)
  const [final, setFinal] = useState(0)
  const timer = useRef(0),
    ref = useRef<HTMLButtonElement>(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const tier = TIERS.find(([min]) => combo >= min)?.[1]
  return (
    <div className="mv-c mv-combo" data-tier={tier?.toLowerCase()} style={vars({ '--w': `${windowMs}ms` })}>
      <div className="mv-combo-hud" aria-hidden>
        {combo > 0 ? (
          <span key={combo} className="mv-combo-count">
            <b>×{combo}</b>
            {tier && <em>{tier}!</em>}
          </span>
        ) : (
          <span className="mv-combo-idle">Best ×{best}</span>
        )}
        {combo > 0 && <span key={`t${combo}`} className="mv-combo-timer" />}
      </div>
      <button
        ref={ref}
        type="button"
        className="mv-combo-btn"
        onClick={() => {
          const n = combo + 1
          setCombo(n)
          setBest((b) => Math.max(b, n))
          onHit?.(n)
          if (TIERS.some(([min]) => min === n)) emit(ref.current, 'release', { combo: n })
          clearTimeout(timer.current)
          timer.current = window.setTimeout(() => {
            setCombo(0)
            setFinal(n)
            onFinish?.(n)
          }, windowMs)
        }}
      >
        <Swords aria-hidden />
        {label}
      </button>
      <span role="status" className="mv-sr">
        {final ? `Combo of ${final}` : ''}
      </span>
    </div>
  )
}

export function DownloadButton({
  label = 'Download',
  href,
  filename = 'multiverse-ui.txt',
  data = 'Multiverse UI power-up kit\n',
  resetMs = 2200,
  onDownload,
  onError,
}: ControlProps & {
  label?: string
  href?: string
  filename?: string
  data?: BlobPart
  resetMs?: number
  onDownload?: (file: Blob) => void
  onError?: (err: unknown) => void
}) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [p, setP] = useState(0)
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (state !== 'done' && state !== 'error') return
    const t = setTimeout(() => {
      setState('idle')
      setP(0)
    }, resetMs)
    return () => clearTimeout(t)
  }, [state, resetMs])
  async function run() {
    if (state === 'busy') return
    setState('busy')
    setP(0)
    try {
      let blob: Blob
      if (href) {
        const res = await fetch(href)
        if (!res.ok || !res.body) throw new Error(`Download failed: ${res.status}`)
        const total = Number(res.headers.get('content-length')) || 0,
          reader = res.body.getReader(),
          parts: BlobPart[] = []
        for (let got = 0; ;) {
          const { done, value } = await reader.read()
          if (done) break
          parts.push(value)
          got += value.length
          if (total) setP(got / total)
        }
        blob = new Blob(parts, { type: res.headers.get('content-type') ?? '' })
      } else blob = new Blob([data], { type: 'text/plain' })
      const url = URL.createObjectURL(blob),
        a = document.createElement('a')
      a.href = url
      a.download = filename
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setP(1)
      setState('done')
      emit(ref.current, 'change', { held: 1 })
      onDownload?.(blob)
    } catch (err) {
      setState('error')
      onError?.(err)
    }
  }
  const Icon = state === 'done' ? Check : state === 'error' ? X : Download
  return (
    <button
      ref={ref}
      type="button"
      className="mv-c mv-dl"
      data-state={state}
      style={vars({ '--p': p })}
      aria-busy={state === 'busy'}
      onClick={run}
    >
      <span className="mv-dl-fill" aria-hidden />
      <span className="mv-dl-ico" aria-hidden>
        <Icon />
      </span>
      <span className="mv-dl-label" aria-live="polite">
        {state === 'busy'
          ? `${Math.round(p * 100)}%`
          : state === 'done'
            ? 'Saved!'
            : state === 'error'
              ? 'Retry'
              : label}
      </span>
    </button>
  )
}

export function CopyButton({
  text = 'pnpm add ./multiverse-ui-react.tgz',
  label = 'Copy',
  resetMs = 1600,
  onCopy,
}: ControlProps & { text?: string; label?: string; resetMs?: number; onCopy?: (text: string) => void }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle')
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (state === 'idle') return
    const t = setTimeout(() => setState('idle'), resetMs)
    return () => clearTimeout(t)
  }, [state, resetMs])
  return (
    <div className="mv-c mv-copy" data-state={state}>
      <code className="mv-copy-code">
        <span aria-hidden>$ </span>
        {text}
      </code>
      <button
        ref={ref}
        type="button"
        className="mv-copy-btn"
        aria-label={state === 'ok' ? 'Copied' : label}
        onClick={() =>
          (navigator.clipboard?.writeText(text) ?? Promise.reject()).then(
            () => {
              setState('ok')
              emit(ref.current, 'change')
              onCopy?.(text)
            },
            () => setState('fail'),
          )
        }
      >
        {state === 'ok' ? <Check aria-hidden /> : state === 'fail' ? <X aria-hidden /> : <Copy aria-hidden />}
        <span>{state === 'ok' ? 'Copied!' : state === 'fail' ? 'Blocked' : label}</span>
      </button>
      <span role="status" className="mv-sr">
        {state === 'ok' ? 'Copied to clipboard' : state === 'fail' ? 'Clipboard unavailable' : ''}
      </span>
    </div>
  )
}

export function LikeButton({
  liked,
  defaultLiked = false,
  count = 128,
  label = 'Like',
  onChange,
}: ControlProps & {
  liked?: boolean
  defaultLiked?: boolean
  count?: number
  label?: string
  onChange?: (liked: boolean) => void
}) {
  const [on, setOn] = useControllable(liked, defaultLiked, onChange)
  const ref = useRef<HTMLButtonElement>(null)
  return (
    <button
      ref={ref}
      type="button"
      className="mv-c mv-like"
      aria-pressed={on}
      onClick={() => {
        setOn(!on)
        emit(ref.current, 'change')
      }}
    >
      <span className="mv-like-heart" aria-hidden>
        <Heart />
        {on && (
          <span className="mv-like-burst">
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} style={vars({ '--i': i })} />
            ))}
          </span>
        )}
      </span>
      <span className="mv-like-label">{label}</span>
      <span key={String(on)} className="mv-like-count">
        {(count + (on ? 1 : 0)).toLocaleString()}
      </span>
    </button>
  )
}

export function BookmarkButton({
  saved,
  defaultSaved = false,
  label = 'Save',
  savedLabel = 'Saved',
  onChange,
}: ControlProps & {
  saved?: boolean
  defaultSaved?: boolean
  label?: string
  savedLabel?: string
  onChange?: (saved: boolean) => void
}) {
  const [on, setOn] = useControllable(saved, defaultSaved, onChange)
  const ref = useRef<HTMLButtonElement>(null)
  return (
    <button
      ref={ref}
      type="button"
      className="mv-c mv-bm"
      aria-pressed={on}
      onClick={() => {
        setOn(!on)
        emit(ref.current, 'change')
      }}
    >
      <span className="mv-bm-ribbon" aria-hidden>
        <Bookmark />
      </span>
      <span>{on ? savedLabel : label}</span>
    </button>
  )
}

export function FollowButton({
  name = 'Captain Pow',
  handle = '@captainpow',
  following,
  defaultFollowing = false,
  onChange,
}: ControlProps & {
  name?: string
  handle?: string
  following?: boolean
  defaultFollowing?: boolean
  onChange?: (following: boolean) => void
}) {
  const [on, setOn] = useControllable(following, defaultFollowing, onChange)
  const ref = useRef<HTMLButtonElement>(null)
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
  return (
    <div className="mv-c mv-follow" data-on={on || undefined}>
      <span className="mv-follow-av" aria-hidden>
        {initials}
      </span>
      <span className="mv-follow-who">
        <b>{name}</b>
        <small>{handle}</small>
      </span>
      <button
        ref={ref}
        type="button"
        className="mv-follow-btn"
        aria-pressed={on}
        aria-label={`Follow ${name}`}
        onClick={() => {
          setOn(!on)
          emit(ref.current, 'change')
        }}
      >
        {on ? <UserCheck aria-hidden /> : <UserPlus aria-hidden />}
        <span className="mv-follow-on">{on ? 'Following' : 'Follow'}</span>
        <span className="mv-follow-off" aria-hidden>
          Unfollow
        </span>
      </button>
    </div>
  )
}

export type ShareMethod = 'copy' | 'email' | 'x' | 'native'
const noop = () => () => {}
export function ShareButton({
  url,
  title = 'Multiverse UI',
  text = 'Comic-powered React controls',
  label = 'Share',
  onShare,
}: ControlProps & {
  url?: string
  title?: string
  text?: string
  label?: string
  onShare?: (method: ShareMethod) => void
}) {
  const pop = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null)
  const id = useAnchor()
  const open = usePopoverOpen(pop)
  const native = useSyncExternalStore(
    noop,
    () => 'share' in navigator,
    () => false,
  )
  const [copied, setCopied] = useState(false)
  const link = () => url ?? location.href
  const done = (m: ShareMethod) => {
    onShare?.(m)
    emit(trigger.current, 'change')
    if (m !== 'copy') pop.current?.hidePopover()
  }
  const enc = encodeURIComponent
  return (
    <div className="mv-c mv-share" data-open={open || undefined}>
      <button
        ref={trigger}
        type="button"
        className="mv-share-btn mv-anchor"
        popoverTarget={id}
        aria-expanded={open}
      >
        <span className="mv-share-ico" aria-hidden>
          <Share2 />
        </span>
        {label}
      </button>
      <div
        ref={pop}
        id={id}
        popover="auto"
        className="mv-float mv-share-menu"
        aria-label={`${label} options`}
        role="dialog"
      >
        <button
          type="button"
          onClick={() =>
            navigator.clipboard.writeText(link()).then(() => {
              setCopied(true)
              setTimeout(() => setCopied(false), 1400)
              done('copy')
            })
          }
        >
          {copied ? <Check aria-hidden /> : <Link aria-hidden />}
          {copied ? 'Link copied!' : 'Copy link'}
        </button>
        <a
          href={`mailto:?subject=${enc(title)}`}
          onClick={(e) => {
            e.currentTarget.href = `mailto:?subject=${enc(title)}&body=${enc(`${text} ${link()}`)}`
            done('email')
          }}
        >
          <Mail aria-hidden />
          Email
        </a>
        <a
          href="https://x.com/intent/post"
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            e.currentTarget.href = `https://x.com/intent/post?text=${enc(text)}&url=${enc(link())}`
            done('x')
          }}
        >
          <Send aria-hidden />
          Post on X
        </a>
        {native && (
          <button
            type="button"
            onClick={() =>
              navigator.share({ title, text, url: link() }).then(
                () => done('native'),
                () => {},
              )
            }
          >
            <Share2 aria-hidden />
            More…
          </button>
        )}
      </div>
    </div>
  )
}
