import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import {
  Bell,
  CircleCheck,
  CircleX,
  Info,
  Minus,
  PartyPopper,
  Plus,
  Trash,
  TriangleExclamationPoint,
  X,
  type LucideIcon,
} from 'lucide-react'
import { move } from '../physics'
import {
  clamp,
  emit,
  useAnchor,
  useControllable,
  useDialog,
  useLive,
  usePopoverOpen,
  useReducedMotion,
  useShown,
  vars,
  type ControlProps,
} from './shared'

interface ToastProps extends ControlProps {
  title?: string
  message?: string
  duration?: number
  triggerLabel?: string
  actionLabel?: string
  open?: boolean
  defaultOpen?: boolean
  onAction?: () => void
  onOpenChange?: (open: boolean) => void
}

function Toast({
  tone,
  icon: Icon,
  title,
  message,
  duration = 6000,
  triggerLabel,
  actionLabel,
  open,
  defaultOpen = true,
  onAction,
  onOpenChange,
}: ToastProps & { tone: 'success' | 'error'; icon: LucideIcon }) {
  const [o, setO] = useControllable(open, defaultOpen, onOpenChange)
  const [n, setN] = useState(0)
  const [dx, setDx] = useState(0)
  const [container, live] = useLive<HTMLDivElement>()
  const [hovered, hover] = useState(false)
  const [focused, focus] = useState(false)
  const remaining = useRef(duration)
  const drag = useRef<{ x: number; id: number } | null>(null),
    trigger = useRef<HTMLButtonElement>(null)
  const close = () => {
    setDx(0)
    setO(false)
  }
  useEffect(() => {
    remaining.current = duration
    if (!o) {
      focus(false)
      hover(false)
    }
  }, [n, o, duration])
  useEffect(() => {
    if (!o || !live || hovered || focused || duration <= 0) return
    const start = performance.now()
    const timer = setTimeout(() => {
      setDx(0)
      setO(false)
    }, remaining.current)
    return () => {
      clearTimeout(timer)
      remaining.current -= performance.now() - start
    }
  }, [n, o, duration, live, hovered, focused, setO])
  return (
    <div ref={container} className="mv-c mv-toasts" data-tone={tone}>
      <button
        ref={trigger}
        type="button"
        className="mv-toast-trigger"
        onClick={() => {
          setDx(0)
          setN(n + 1)
          setO(true)
          emit(trigger.current, tone === 'error' ? 'destroy' : 'change')
        }}
      >
        {triggerLabel}
      </button>
      <div className="mv-toast-region" role={tone === 'error' ? 'alert' : 'status'}>
        {o && (
          <div
            key={n}
            className="mv-toast"
            onPointerEnter={() => hover(true)}
            onPointerLeave={() => hover(false)}
            onFocus={() => focus(true)}
            onBlur={() => focus(false)}
            data-drag={drag.current ? '' : undefined}
            style={vars({ '--dur': `${duration}ms`, '--dx': `${dx}px` })}
            onPointerDown={(e) => {
              if ((e.target as Element).closest('button')) return
              drag.current = { x: e.clientX, id: e.pointerId }
              e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerMove={(e) => {
              if (drag.current?.id === e.pointerId) setDx(e.clientX - drag.current.x)
            }}
            onPointerUp={() => {
              if (!drag.current) return
              drag.current = null
              if (Math.abs(dx) > 80) close()
              else setDx(0)
            }}
            onPointerCancel={() => {
              drag.current = null
              setDx(0)
            }}
          >
            <span className="mv-toast-stamp" aria-hidden>
              <Icon />
            </span>
            <div className="mv-toast-body">
              <b>{title}</b>
              <p>{message}</p>
            </div>
            {actionLabel && (
              <button
                type="button"
                className="mv-toast-act"
                onClick={() => {
                  onAction?.()
                  close()
                }}
              >
                {actionLabel}
              </button>
            )}
            <button type="button" className="mv-toast-x" aria-label="Dismiss" onClick={close}>
              <X aria-hidden />
            </button>
            {duration > 0 && <span className="mv-toast-bar mv-keep" aria-hidden />}
          </div>
        )}
      </div>
    </div>
  )
}

export function SuccessToast({
  title = 'Saved!',
  message = 'Your hero is ready for action.',
  triggerLabel = 'Save hero',
  ...rest
}: ToastProps) {
  return (
    <Toast
      tone="success"
      icon={CircleCheck}
      title={title}
      message={message}
      triggerLabel={triggerLabel}
      {...rest}
    />
  )
}

export function ErrorToast({
  title = 'Mission failed',
  message = 'The portal closed mid-jump.',
  triggerLabel = 'Open portal',
  actionLabel = 'Retry',
  ...rest
}: ToastProps) {
  return (
    <Toast
      tone="error"
      icon={CircleX}
      title={title}
      message={message}
      triggerLabel={triggerLabel}
      actionLabel={actionLabel}
      {...rest}
    />
  )
}

export function WarningAlert({
  title = 'Heads up!',
  message = 'Shield at 15%. Recharge before the next mission.',
  actionLabel = 'Recharge',
  dismissible = true,
  onAction,
  onDismiss,
}: ControlProps & {
  title?: string
  message?: string
  actionLabel?: string
  dismissible?: boolean
  onAction?: () => void
  onDismiss?: () => void
}) {
  const [open, setOpen] = useState(true)
  const back = useRef<HTMLButtonElement>(null),
    x = useRef<HTMLButtonElement>(null),
    refocus = useRef(false)
  useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    ;(open ? x : back).current?.focus()
  }, [open])
  return (
    <div className="mv-c mv-warn-wrap">
      {open ? (
        <div className="mv-warn" role="alert">
          <span className="mv-warn-ico" aria-hidden>
            <TriangleExclamationPoint />
          </span>
          <div className="mv-warn-body">
            <b>{title}</b>
            <p>{message}</p>
            {actionLabel && (
              <button
                type="button"
                className="mv-warn-act"
                onClick={(e) => {
                  onAction?.()
                  emit(e.currentTarget, 'change')
                }}
              >
                {actionLabel}
              </button>
            )}
          </div>
          {dismissible && (
            <button
              ref={x}
              type="button"
              className="mv-warn-x"
              aria-label="Dismiss alert"
              onClick={() => {
                refocus.current = true
                setOpen(false)
                onDismiss?.()
              }}
            >
              <X aria-hidden />
            </button>
          )}
        </div>
      ) : (
        <button
          ref={back}
          type="button"
          className="mv-warn-undo"
          onClick={() => {
            refocus.current = true
            setOpen(true)
          }}
        >
          Alert dismissed · <u>Undo</u>
        </button>
      )}
    </div>
  )
}

export interface Notice {
  id: string
  title: string
  time: string
  read?: boolean
}
const NOTICES: readonly Notice[] = [
  { id: '1', title: 'Storm joined your team', time: '2m' },
  { id: '2', title: 'Issue #12 is out now', time: '1h' },
  { id: '3', title: 'Your cape is back from the cleaners', time: '1d', read: true },
]

export function NotificationBell({
  label = 'Notifications',
  items = NOTICES,
  onOpen,
  onItemClick,
  onMarkAllRead,
}: ControlProps & {
  label?: string
  items?: readonly Notice[]
  onOpen?: () => void
  onItemClick?: (n: Notice) => void
  onMarkAllRead?: () => void
}) {
  const [list, setList] = useState(items)
  const pop = useRef<HTMLDivElement>(null),
    btn = useRef<HTMLButtonElement>(null)
  const id = useAnchor()
  const open = usePopoverOpen(pop, (o) => {
    if (o) onOpen?.()
  })
  const unread = list.filter((n) => !n.read).length
  return (
    <div className="mv-c mv-bell" data-unread={unread || undefined}>
      <button
        ref={btn}
        type="button"
        className="mv-bell-btn mv-anchor"
        popoverTarget={id}
        aria-expanded={open}
        aria-label={`${label}, ${unread} unread`}
      >
        <Bell className="mv-bell-ico" aria-hidden />
        {unread > 0 && (
          <span key={unread} className="mv-bell-badge" aria-hidden>
            {unread}
          </span>
        )}
      </button>
      <div
        ref={pop}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={label}
        className="mv-float mv-bell-panel"
      >
        <div className="mv-bell-head">
          <b>{label}</b>
          <button
            type="button"
            disabled={!unread}
            onClick={() => {
              setList((l) => l.map((n) => ({ ...n, read: true })))
              onMarkAllRead?.()
              emit(btn.current, 'change')
            }}
          >
            Mark all read
          </button>
        </div>
        <ul>
          {list.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                data-unread={!n.read || undefined}
                onClick={() => {
                  setList((l) => l.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
                  onItemClick?.(n)
                }}
              >
                <span className="mv-bell-dot" aria-hidden />
                <span className="mv-bell-title">
                  {n.title}
                  {!n.read && <span className="mv-sr"> (unread)</span>}
                </span>
                <time>{n.time}</time>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function useModal() {
  const [open, setOpen] = useState(false)
  const dlg = useRef<HTMLDialogElement>(null)
  useDialog(dlg, open)
  return { open, setOpen, dlg }
}

export function ConfirmDialog({
  triggerLabel = 'Delete universe',
  title = 'Delete Earth-961?',
  message = 'Every timeline in it goes too. The multiverse has no undo button.',
  confirmLabel = 'Delete it',
  cancelLabel = 'Keep it',
  confirmText,
  onConfirm,
  onCancel,
}: ControlProps & {
  triggerLabel?: string
  title?: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  confirmText?: string
  onConfirm?: () => void
  onCancel?: () => void
}) {
  const { open, setOpen, dlg } = useModal()
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState<'yes' | 'no' | null>(null)
  const trigger = useRef<HTMLButtonElement>(null),
    id = useId()
  const finish = (yes: boolean) => {
    if (!open) return
    setOpen(false)
    setResult(yes ? 'yes' : 'no')
    ;(yes ? onConfirm : onCancel)?.()
    emit(trigger.current, yes ? 'destroy' : 'restore')
  }
  return (
    <div className="mv-c mv-confirm">
      <button
        ref={trigger}
        type="button"
        className="mv-confirm-trigger"
        aria-haspopup="dialog"
        onClick={() => {
          setTyped('')
          setOpen(true)
        }}
      >
        <Trash aria-hidden />
        {triggerLabel}
      </button>
      <p className="mv-confirm-result" role="status">
        {result === 'yes' ? 'Universe deleted.' : result === 'no' ? 'Phew. Universe kept.' : ''}
      </p>
      <dialog
        ref={dlg}
        role="alertdialog"
        aria-labelledby={`${id}t`}
        aria-describedby={`${id}d`}
        className="mv-dialog mv-confirm-dlg"
        onClose={() => finish(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) finish(false)
        }}
      >
        <div className="mv-dialog-inner">
          <span className="mv-confirm-burst" aria-hidden>
            <TriangleExclamationPoint />
          </span>
          <h2 id={`${id}t`}>{title}</h2>
          <p id={`${id}d`}>{message}</p>
          {confirmText && (
            <label className="mv-confirm-type">
              Type <b>{confirmText}</b> to confirm
              <input
                value={typed}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setTyped(e.target.value)}
              />
            </label>
          )}
          <div className="mv-dialog-actions">
            <button type="button" className="mv-dialog-btn" autoFocus onClick={() => finish(false)}>
              {cancelLabel}
            </button>
            <button
              type="button"
              className="mv-dialog-btn mv-danger"
              disabled={!!confirmText && typed !== confirmText}
              onClick={() => finish(true)}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  )
}

export function Modal({
  triggerLabel = 'Open briefing',
  title = 'Mission briefing',
  children,
  confirmLabel = 'Accept mission',
  size = 'md',
  onConfirm,
  onOpenChange,
}: ControlProps & {
  triggerLabel?: string
  title?: string
  children?: ReactNode
  confirmLabel?: string
  size?: 'sm' | 'md' | 'lg'
  onConfirm?: () => void
  onOpenChange?: (open: boolean) => void
}) {
  const { open, setOpen, dlg } = useModal()
  const trigger = useRef<HTMLButtonElement>(null),
    id = useId()
  const set = (o: boolean) => {
    if (o === open) return
    setOpen(o)
    onOpenChange?.(o)
  }
  return (
    <div className="mv-c mv-modal">
      <button
        ref={trigger}
        type="button"
        className="mv-modal-trigger"
        aria-haspopup="dialog"
        onClick={() => set(true)}
      >
        {triggerLabel}
      </button>
      <dialog
        ref={dlg}
        aria-labelledby={`${id}t`}
        className="mv-dialog mv-modal-dlg"
        data-size={size}
        onClose={() => set(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) set(false)
        }}
      >
        <div className="mv-dialog-inner">
          <header className="mv-modal-head">
            <span className="mv-modal-kicker" aria-hidden>
              Top secret
            </span>
            <h2 id={`${id}t`}>{title}</h2>
            <button type="button" className="mv-modal-x" aria-label="Close" onClick={() => set(false)}>
              <X aria-hidden />
            </button>
          </header>
          <div className="mv-modal-body">
            {children ?? (
              <>
                <p>A rogue meteor is heading for Metro City. Your squad has 90 seconds to redirect it.</p>
                <ul>
                  <li>Rendezvous at the clock tower</li>
                  <li>Bring the gauntlet, not the cape</li>
                  <li>Do not touch the glowing rock</li>
                </ul>
              </>
            )}
          </div>
          <footer className="mv-dialog-actions">
            <button type="button" className="mv-dialog-btn" onClick={() => set(false)}>
              Later
            </button>
            <button
              type="button"
              className="mv-dialog-btn mv-go"
              autoFocus
              onClick={() => {
                onConfirm?.()
                emit(trigger.current, 'change')
                set(false)
              }}
            >
              {confirmLabel}
            </button>
          </footer>
        </div>
      </dialog>
    </div>
  )
}

export function Tooltip({
  label = 'Hover me',
  content = 'Super speed: 4× faster than light',
  side = 'top',
  delay = 300,
  onOpenChange,
}: ControlProps & {
  label?: ReactNode
  content?: ReactNode
  side?: 'top' | 'bottom'
  delay?: number
  onOpenChange?: (open: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const tip = useRef<HTMLDivElement>(null),
    timer = useRef(0)
  const id = useAnchor()
  useShown(tip, open)
  const later = (o: boolean, ms: number) => {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setOpen(o)
      onOpenChange?.(o)
    }, ms)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') later(false, 0)
    }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  })
  return (
    <span className="mv-c mv-tip" data-side={side}>
      <button
        type="button"
        className="mv-tip-trigger mv-anchor"
        aria-describedby={id}
        onPointerEnter={() => later(true, delay)}
        onPointerLeave={() => later(false, 120)}
        onFocus={() => later(true, 0)}
        onBlur={() => later(false, 0)}
      >
        <Info aria-hidden />
        {label}
      </button>
      <div
        ref={tip}
        id={id}
        role="tooltip"
        popover="manual"
        className="mv-float mv-tip-box"
        onPointerEnter={() => clearTimeout(timer.current)}
        onPointerLeave={() => later(false, 120)}
      >
        {content}
      </div>
    </span>
  )
}

export function Popover({
  triggerLabel = 'Hero info',
  title = 'Captain Pow',
  children,
  actionLabel = 'View profile',
  onAction,
  onOpenChange,
}: ControlProps & {
  triggerLabel?: string
  title?: string
  children?: ReactNode
  actionLabel?: string
  onAction?: () => void
  onOpenChange?: (open: boolean) => void
}) {
  const pop = useRef<HTMLDivElement>(null),
    btn = useRef<HTMLButtonElement>(null)
  const id = useAnchor()
  const open = usePopoverOpen(pop, onOpenChange)
  return (
    <div className="mv-c mv-pop">
      <button
        ref={btn}
        type="button"
        className="mv-pop-trigger mv-anchor"
        popoverTarget={id}
        aria-expanded={open}
      >
        {triggerLabel}
      </button>
      <div
        ref={pop}
        id={id}
        popover="auto"
        role="dialog"
        aria-labelledby={`${id}t`}
        className="mv-float mv-pop-box"
      >
        <div className="mv-pop-head">
          <span className="mv-pop-av" aria-hidden>
            CP
          </span>
          <b id={`${id}t`}>{title}</b>
          <button
            type="button"
            popoverTarget={id}
            popoverTargetAction="hide"
            aria-label="Close"
            className="mv-pop-x"
          >
            <X aria-hidden />
          </button>
        </div>
        <div className="mv-pop-body">
          {children ?? <p>Level 42 speedster. Allergic to kryptonite and Mondays.</p>}
        </div>
        <button
          type="button"
          className="mv-pop-act"
          onClick={() => {
            onAction?.()
            emit(btn.current, 'change')
            pop.current?.hidePopover()
          }}
        >
          {actionLabel}
        </button>
      </div>
    </div>
  )
}

interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  vr: number
  s: number
  c: string
  k: number
  t: number
}

export function CelebrationAnimation({
  label = 'Celebrate!',
  message = 'Wow!',
  autoPlay = false,
  onCelebrate,
  options,
}: ControlProps & { label?: string; message?: string; autoPlay?: boolean; onCelebrate?: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    bits = useRef<Bit[]>([]),
    raf = useRef(0),
    played = useRef(false)
  const [ref, live] = useLive<HTMLDivElement>()
  const [shots, setShots] = useState(0)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (!live) {
      cancelAnimationFrame(raf.current)
      bits.current = []
    }
  }, [live])
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const fire = () => {
    setShots((s) => s + 1)
    onCelebrate?.()
    emit(ref.current, 'change')
    const c = canvas.current,
      ctx = c?.getContext('2d')
    if (reduced || options?.intensity === 0 || options?.particles === 0 || !c || !ctx) return
    const r = c.getBoundingClientRect(),
      dpr = Math.min(2, devicePixelRatio || 1),
      cs = getComputedStyle(c)
    c.width = r.width * dpr
    c.height = r.height * dpr
    const colors = ['--mv-primary', '--mv-secondary', '--k']
      .map((v) => cs.getPropertyValue(v).trim() || '#ff3b30')
      .concat('#ffffff')
    const ink = colors[2]!,
      n = clamp(Math.round(options?.particles ?? 90), 10, 300)
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.95,
        sp = 320 + Math.random() * 440
      bits.current.push({
        x: r.width / 2,
        y: r.height * 0.62,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: Math.random() * 6,
        vr: (Math.random() - 0.5) * 16,
        s: 5 + Math.random() * 6,
        c: colors[i % colors.length]!,
        k: i % 3,
        t: 0,
      })
    }
    cancelAnimationFrame(raf.current)
    let last = performance.now()
    const tick = (t: number) => {
      const dt = Math.min(0.04, (t - last) / 1000)
      last = t
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, r.width, r.height)
      ctx.lineWidth = 1.5
      ctx.strokeStyle = ink
      bits.current = bits.current.filter((b) => (b.t += dt) < 2.8)
      for (const b of bits.current) {
        move(b, dt, 1300, 1.1, r.height - b.s)
        b.r += b.vr * dt
        ctx.globalAlpha = clamp((2.8 - b.t) * 2, 0, 1)
        ctx.fillStyle = b.c
        ctx.save()
        ctx.translate(b.x, b.y)
        ctx.rotate(b.r)
        ctx.beginPath()
        if (b.k === 0) ctx.rect(-b.s / 2, -b.s / 4, b.s, b.s / 2)
        else if (b.k === 1) ctx.arc(0, 0, b.s / 2.4, 0, Math.PI * 2)
        else {
          ctx.moveTo(0, -b.s / 2)
          ctx.lineTo(b.s / 2, b.s / 2)
          ctx.lineTo(-b.s / 2, b.s / 2)
          ctx.closePath()
        }
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }
      if (bits.current.length) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }
  useEffect(() => {
    if (autoPlay && live && !played.current) {
      played.current = true
      fire()
    }
  })
  return (
    <div ref={ref} className="mv-c mv-party">
      <canvas ref={canvas} className="mv-party-canvas" aria-hidden />
      {shots > 0 && (
        <span key={shots} className="mv-party-burst" aria-hidden>
          <b>{message}</b>
        </span>
      )}
      <button type="button" className="mv-party-btn" onClick={fire}>
        <PartyPopper aria-hidden />
        {label}
      </button>
      <span role="status" className="mv-sr">
        {shots ? `${message} Celebrated ${shots} time${shots > 1 ? 's' : ''}` : ''}
      </span>
    </div>
  )
}

export function AnimatedCounter({
  label = 'Fans',
  value,
  defaultValue = 1280,
  step = 25,
  min = 0,
  locale = 'en-US',
  onChange,
}: ControlProps & {
  label?: string
  value?: number
  defaultValue?: number
  step?: number
  min?: number
  locale?: string
  onChange?: (v: number) => void
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange)
  const ref = useRef<HTMLDivElement>(null),
    id = useId()
  const text = v.toLocaleString(locale)
  const bump = (d: number) => {
    const n = Math.max(min, v + d)
    if (n !== v) {
      setV(n)
      emit(ref.current, 'change')
    }
  }
  return (
    <div ref={ref} className="mv-c mv-count">
      <span id={id} className="mv-count-label">
        {label}
      </span>
      <div className="mv-count-num" role="status" aria-labelledby={id}>
        <span className="mv-sr">{text}</span>
        <span className="mv-count-digits" aria-hidden>
          {[...text].map((ch, i) => {
            const key = text.length - i
            return /\d/.test(ch) ? (
              <span key={key} className="mv-count-col" style={vars({ '--d': ch })}>
                <span>
                  {[...'0123456789'].map((d) => (
                    <i key={d}>{d}</i>
                  ))}
                </span>
              </span>
            ) : (
              <span key={`s${key}`} className="mv-count-sep">
                {ch}
              </span>
            )
          })}
        </span>
      </div>
      <div className="mv-count-btns">
        <button
          type="button"
          aria-label={`Remove ${step} ${label.toLowerCase()}`}
          disabled={v <= min}
          onClick={() => bump(-step)}
        >
          <Minus aria-hidden />
        </button>
        <button type="button" aria-label={`Add ${step} ${label.toLowerCase()}`} onClick={() => bump(step)}>
          <Plus aria-hidden />
          {step}
        </button>
      </div>
    </div>
  )
}
