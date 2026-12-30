import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import {
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  FileUp,
  Flame,
  Paperclip,
  Pipette,
  Plus,
  Shield,
  Sparkles,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import {
  clamp,
  emit,
  roving,
  useAnchor,
  useControllable,
  usePopoverOpen,
  useShown,
  vars,
  type ControlProps,
} from './shared'

export interface Option {
  value: string
  label: string
  icon?: LucideIcon
}

function useCombo(items: readonly Option[], current: number, pick: (i: number) => void, multi: boolean) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const list = useRef<HTMLDivElement>(null),
    kb = useRef(false),
    typed = useRef({ s: '', t: 0 })
  useShown(list, open)
  useEffect(() => {
    if (open) list.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' })
  }, [active, open])
  const show = (i: number) => {
    setActive(clamp(i, 0, items.length - 1))
    setOpen(true)
  }
  const choose = (i: number) => {
    pick(i)
    if (!multi) setOpen(false)
  }
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const n = items.length,
      from = open ? active : Math.max(0, current)
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      kb.current = true
      if (open) choose(active)
      else show(from)
      return
    }
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      setOpen(false)
      return
    }
    if (e.key === 'Tab') {
      setOpen(false)
      return
    }
    const next = roving(e.key, from, n)
    if (next !== null) {
      e.preventDefault()
      if (open) setActive(next)
      else show(e.key.startsWith('Arrow') ? from : next)
      return
    }
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const t = typed.current,
        now = performance.now()
      t.s = now - t.t > 600 ? e.key.toLowerCase() : t.s + e.key.toLowerCase()
      t.t = now
      const hit = items
        .map((_, k) => (from + (t.s.length > 1 ? 0 : 1) + k) % n)
        .find((k) => items[k]!.label.toLowerCase().startsWith(t.s))
      if (hit !== undefined) show(hit)
    }
  }
  return {
    open,
    active,
    list,
    setActive,
    choose,
    onKeyDown,
    onKeyUp: () => {
      setTimeout(() => {
        kb.current = false
      })
    },
    onClick: () => {
      if (kb.current) return
      if (open) setOpen(false)
      else show(Math.max(0, current))
    },
    onBlur: () => setOpen(false),
  }
}

const UNIVERSES: readonly Option[] = [
  { value: 'marvel', label: 'Marvel', icon: Zap },
  { value: 'dc', label: 'DC', icon: Shield },
  { value: 'anime', label: 'Anime', icon: Flame },
  { value: 'manga', label: 'Manga', icon: BookOpen },
  { value: 'indie', label: 'Indie', icon: Sparkles },
]

export function Dropdown({
  label = 'Universe',
  items = UNIVERSES,
  value,
  defaultValue = '',
  placeholder = 'Pick a universe',
  onChange,
}: ControlProps & {
  label?: string
  items?: readonly Option[]
  value?: string
  defaultValue?: string
  placeholder?: string
  onChange?: (value: string) => void
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange)
  const btn = useRef<HTMLButtonElement>(null)
  const id = useAnchor()
  const cur = items.findIndex((o) => o.value === v),
    sel = items[cur]
  const c = useCombo(
    items,
    cur,
    (i) => {
      const o = items[i]
      if (o) {
        setV(o.value)
        emit(btn.current, 'change')
      }
    },
    false,
  )
  return (
    <div className="mv-c mv-dd" data-open={c.open || undefined}>
      <span id={`${id}l`} className="mv-field-label">
        {label}
      </span>
      <button
        ref={btn}
        type="button"
        role="combobox"
        className="mv-dd-btn mv-anchor"
        aria-labelledby={`${id}l`}
        aria-haspopup="listbox"
        aria-expanded={c.open}
        aria-controls={id}
        aria-activedescendant={c.open ? `${id}-${c.active}` : undefined}
        onClick={c.onClick}
        onKeyDown={c.onKeyDown}
        onKeyUp={c.onKeyUp}
        onBlur={c.onBlur}
      >
        {sel?.icon && (
          <span className="mv-dd-ico" aria-hidden>
            <sel.icon />
          </span>
        )}
        <span className="mv-dd-value" data-empty={!sel || undefined}>
          {sel?.label ?? placeholder}
        </span>
        <ChevronDown className="mv-dd-chev" aria-hidden />
      </button>
      <div
        ref={c.list}
        id={id}
        role="listbox"
        popover="manual"
        aria-labelledby={`${id}l`}
        className="mv-float mv-list"
      >
        {items.map((o, i) => (
          <div
            key={o.value}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === cur}
            data-active={i === c.active || undefined}
            onPointerDown={(e) => e.preventDefault()}
            onPointerMove={() => c.setActive(i)}
            onClick={() => c.choose(i)}
          >
            {o.icon && <o.icon aria-hidden />}
            <span>{o.label}</span>
            {i === cur && <Check className="mv-list-check" aria-hidden />}
          </div>
        ))}
      </div>
    </div>
  )
}

const SQUAD: readonly Option[] = [
  { value: 'storm', label: 'Storm' },
  { value: 'thor', label: 'Thor' },
  { value: 'goku', label: 'Goku' },
  { value: 'diana', label: 'Diana' },
  { value: 'miles', label: 'Miles' },
  { value: 'nami', label: 'Nami' },
]

export function MultiSelect({
  label = 'Squad',
  items = SQUAD,
  value,
  defaultValue = ['storm', 'goku'],
  max,
  placeholder = 'Add heroes',
  onChange,
}: ControlProps & {
  label?: string
  items?: readonly Option[]
  value?: string[]
  defaultValue?: string[]
  max?: number
  placeholder?: string
  onChange?: (value: string[]) => void
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange)
  const btn = useRef<HTMLButtonElement>(null)
  const id = useAnchor()
  const toggle = (val: string) => {
    const on = v.includes(val)
    if (!on && max && v.length >= max) return
    setV(on ? v.filter((x) => x !== val) : [...v, val])
    emit(btn.current, 'change')
  }
  const c = useCombo(
    items,
    -1,
    (i) => {
      const o = items[i]
      if (o) toggle(o.value)
    },
    true,
  )
  const name = (val: string) => items.find((o) => o.value === val)?.label ?? val
  return (
    <div className="mv-c mv-ms" data-open={c.open || undefined}>
      <span id={`${id}l`} className="mv-field-label">
        {label}
        {max ? ` (max ${max})` : ''}
      </span>
      <div className="mv-ms-box mv-anchor">
        <ul className="mv-ms-chips" aria-label={`Selected ${label}`}>
          {v.map((val) => (
            <li key={val}>
              <span>{name(val)}</span>
              <button type="button" aria-label={`Remove ${name(val)}`} onClick={() => toggle(val)}>
                <X aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <button
          ref={btn}
          type="button"
          role="combobox"
          className="mv-ms-btn"
          aria-labelledby={`${id}l`}
          aria-haspopup="listbox"
          aria-expanded={c.open}
          aria-controls={id}
          aria-activedescendant={c.open ? `${id}-${c.active}` : undefined}
          onClick={c.onClick}
          onKeyDown={c.onKeyDown}
          onKeyUp={c.onKeyUp}
          onBlur={c.onBlur}
        >
          <Plus aria-hidden />
          <span>{v.length ? 'Add' : placeholder}</span>
        </button>
      </div>
      <div
        ref={c.list}
        id={id}
        role="listbox"
        popover="manual"
        aria-multiselectable="true"
        aria-labelledby={`${id}l`}
        className="mv-float mv-list"
      >
        {items.map((o, i) => (
          <div
            key={o.value}
            id={`${id}-${i}`}
            role="option"
            aria-selected={v.includes(o.value)}
            data-active={i === c.active || undefined}
            onPointerDown={(e) => e.preventDefault()}
            onPointerMove={() => c.setActive(i)}
            onClick={() => c.choose(i)}
          >
            <span className="mv-list-box" aria-hidden>
              <Check />
            </span>
            <span>{o.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const d0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const plusDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const plusMonths = (d: Date, n: number) =>
  new Date(
    d.getFullYear(),
    d.getMonth() + n,
    Math.min(d.getDate(), new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate()),
  )
const sameDay = (a?: Date | null, b?: Date | null) => !!a && !!b && a.toDateString() === b.toDateString()
const DAY_KEYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

export function DatePicker({
  label = 'Launch date',
  value,
  defaultValue = null,
  min,
  max,
  locale = 'en-US',
  weekStartsOn = 1,
  onChange,
}: ControlProps & {
  label?: string
  value?: Date | null
  defaultValue?: Date | null
  min?: Date
  max?: Date
  locale?: string
  weekStartsOn?: number
  onChange?: (date: Date | null) => void
}) {
  const [v, setV] = useControllable<Date | null>(value, defaultValue, onChange)
  const pop = useRef<HTMLDivElement>(null),
    btn = useRef<HTMLButtonElement>(null),
    grid = useRef<HTMLTableElement>(null),
    moveFocus = useRef(false)
  const id = useAnchor()
  const [focus, setFocus] = useState<Date | null>(null)
  const open = usePopoverOpen(pop, (o) => {
    if (o) {
      moveFocus.current = true
      setFocus(d0(v ?? new Date()))
    }
  })
  useEffect(() => {
    if (!open || !moveFocus.current) return
    moveFocus.current = false
    grid.current?.querySelector<HTMLElement>('button[tabindex="0"]')?.focus()
  }, [open, focus])
  const ok = (d: Date) => (!min || d >= d0(min)) && (!max || d <= d0(max))
  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(locale, o)
  const choose = (d: Date | null) => {
    if (d && !ok(d)) return
    setV(d)
    emit(btn.current, 'change')
    pop.current?.hidePopover()
    btn.current?.focus()
  }
  const offset = (d: Date) => (d.getDay() - weekStartsOn + 7) % 7
  let body = null
  if (open && focus) {
    const first = new Date(focus.getFullYear(), focus.getMonth(), 1),
      start = plusDays(first, -offset(first)),
      today = d0(new Date())
    const weeks = Array.from({ length: 6 }, (_, w) =>
      Array.from({ length: 7 }, (_, k) => plusDays(start, w * 7 + k)),
    )
    const nav = (d: Date) => {
      moveFocus.current = true
      setFocus(d)
    }
    body = (
      <>
        <div className="mv-cal-head">
          <button type="button" aria-label="Previous month" onClick={() => setFocus(plusMonths(focus, -1))}>
            <ChevronLeft aria-hidden />
          </button>
          <b id={`${id}m`} aria-live="polite">
            {fmt(first, { month: 'long', year: 'numeric' })}
          </b>
          <button type="button" aria-label="Next month" onClick={() => setFocus(plusMonths(focus, 1))}>
            <ChevronRight aria-hidden />
          </button>
        </div>
        <table ref={grid} role="grid" aria-labelledby={`${id}m`} className="mv-cal-grid">
          <thead>
            <tr>
              {weeks[0]!.map((d) => (
                <th key={d.getDay()} scope="col" abbr={fmt(d, { weekday: 'long' })}>
                  {fmt(d, { weekday: 'narrow' })}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((w, i) => (
              <tr key={i}>
                {w.map((d) => (
                  <td key={d.getTime()} aria-selected={sameDay(d, v)}>
                    <button
                      type="button"
                      tabIndex={sameDay(d, focus) ? 0 : -1}
                      aria-disabled={!ok(d) || undefined}
                      data-out={d.getMonth() !== focus.getMonth() || undefined}
                      aria-current={sameDay(d, today) ? 'date' : undefined}
                      aria-label={fmt(d, { dateStyle: 'full' })}
                      onClick={() => choose(d)}
                      onKeyDown={(e) => {
                        const k = DAY_KEYS[e.key]
                        const next = k
                          ? plusDays(focus, k)
                          : e.key === 'PageUp' || e.key === 'PageDown'
                            ? plusMonths(focus, (e.key === 'PageUp' ? -1 : 1) * (e.shiftKey ? 12 : 1))
                            : e.key === 'Home'
                              ? plusDays(focus, -offset(focus))
                              : e.key === 'End'
                                ? plusDays(focus, 6 - offset(focus))
                                : null
                        if (next) {
                          e.preventDefault()
                          nav(next)
                        }
                      }}
                    >
                      {d.getDate()}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mv-cal-foot">
          <button type="button" onClick={() => choose(d0(new Date()))}>
            Today
          </button>
          <button type="button" onClick={() => choose(null)}>
            Clear
          </button>
        </div>
      </>
    )
  }
  return (
    <div className="mv-c mv-date">
      <span className="mv-field-label" aria-hidden>
        {label}
      </span>
      <button
        ref={btn}
        type="button"
        className="mv-date-btn mv-anchor"
        popoverTarget={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}: ${v ? fmt(v, { dateStyle: 'full' }) : 'not set'}`}
      >
        <span className="mv-date-ico" aria-hidden>
          <Calendar />
        </span>
        {v ? (
          <span className="mv-date-val">
            <b>{v.getDate()}</b>
            {fmt(v, { month: 'short', year: 'numeric', weekday: 'short' })}
          </span>
        ) : (
          <span className="mv-date-val" data-empty>
            Pick a date
          </span>
        )}
      </button>
      <div ref={pop} id={id} popover="auto" role="dialog" aria-label={label} className="mv-float mv-cal">
        {body}
      </div>
    </div>
  )
}

type HSV = { h: number; s: number; v: number }
function hex2hsv(hex: string): HSV {
  const n = parseInt(hex.replace('#', ''), 16),
    r = ((n >> 16) & 255) / 255,
    g = ((n >> 8) & 255) / 255,
    b = (n & 255) / 255
  const mx = Math.max(r, g, b),
    d = mx - Math.min(r, g, b)
  const h = d === 0 ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return { h: h * 60, s: mx ? d / mx : 0, v: mx }
}
function hsv2hex({ h, s, v }: HSV) {
  const f = (n: number) => {
    const k = (n + h / 60) % 6
    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(5)}${f(3)}${f(1)}`
}
const HEX = /^#?([0-9a-f]{6})$/i
const SWATCHES = ['#ff3b30', '#ffcc00', '#34c759', '#0a84ff', '#5e2bff', '#ff2d92', '#141414', '#ffffff']
const PAD_KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
}
type Dropper = new () => { open(): Promise<{ sRGBHex: string }> }
const noop = () => () => {}

export function ColorPicker({
  label = 'Costume color',
  value,
  defaultValue = '#ff3b30',
  swatches = SWATCHES,
  onChange,
}: ControlProps & {
  label?: string
  value?: string
  defaultValue?: string
  swatches?: readonly string[]
  onChange?: (hex: string) => void
}) {
  const [hex, setHex] = useControllable(value, defaultValue, onChange)
  const [hsv, setHsv] = useState(() => hex2hsv(hex))
  const [seen, setSeen] = useState(hex)
  const [draft, setDraft] = useState<string | null>(null)
  const pad = useRef<HTMLDivElement>(null)
  const canDrop = useSyncExternalStore(
    noop,
    () => 'EyeDropper' in window,
    () => false,
  )
  if (hex !== seen) {
    setSeen(hex)
    setHsv(hex2hsv(hex))
  }
  const apply = (next: HSV, commit = true) => {
    const h = hsv2hex(next)
    setHsv(next)
    setSeen(h)
    setHex(h)
    if (commit) emit(pad.current, 'change')
  }
  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    apply(
      {
        ...hsv,
        s: clamp((e.clientX - r.left) / r.width, 0, 1),
        v: clamp(1 - (e.clientY - r.top) / r.height, 0, 1),
      },
      false,
    )
  }
  const pct = (n: number) => Math.round(n * 100)
  return (
    <div
      className="mv-c mv-cp"
      role="group"
      aria-label={label}
      style={vars({ '--hue': hsv.h, '--color': hex })}
    >
      <div className="mv-cp-left">
        <div
          ref={pad}
          className="mv-cp-pad"
          role="slider"
          tabIndex={0}
          aria-label="Saturation and brightness"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct(hsv.s)}
          aria-valuetext={`Saturation ${pct(hsv.s)}%, brightness ${pct(hsv.v)}%`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            fromPointer(e)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) fromPointer(e)
          }}
          onPointerUp={() => emit(pad.current, 'change')}
          onKeyDown={(e) => {
            const k = PAD_KEYS[e.key],
              d = e.shiftKey ? 0.1 : 0.02
            if (k) {
              e.preventDefault()
              apply({ ...hsv, s: clamp(hsv.s + k[0] * d, 0, 1), v: clamp(hsv.v + k[1] * d, 0, 1) })
            }
          }}
        >
          <span className="mv-cp-knob" style={vars({ '--x': hsv.s, '--y': 1 - hsv.v })} aria-hidden />
        </div>
        <input
          type="range"
          className="mv-cp-hue"
          min={0}
          max={359}
          value={Math.round(hsv.h)}
          aria-label="Hue"
          onChange={(e) => apply({ ...hsv, h: +e.target.value }, false)}
        />
      </div>
      <div className="mv-cp-side">
        <div className="mv-cp-preview">
          <span className="mv-cp-chip" aria-hidden />
          {canDrop && (
            <button
              type="button"
              className="mv-cp-drop"
              aria-label="Pick a color from the screen"
              onClick={() =>
                new (window as unknown as { EyeDropper: Dropper }).EyeDropper().open().then(
                  (r) => apply(hex2hsv(r.sRGBHex)),
                  () => {},
                )
              }
            >
              <Pipette aria-hidden />
            </button>
          )}
        </div>
        <input
          className="mv-cp-hex"
          value={draft ?? hex.toUpperCase()}
          aria-label="Hex color"
          spellCheck={false}
          maxLength={7}
          autoComplete="off"
          onChange={(e) => {
            setDraft(e.target.value)
            const m = HEX.exec(e.target.value.trim())
            if (m) apply(hex2hsv(`#${m[1]}`), false)
          }}
          onBlur={() => setDraft(null)}
        />
        <div className="mv-cp-swatches" role="group" aria-label="Swatches">
          {swatches.map((s) => (
            <button
              key={s}
              type="button"
              aria-label={s}
              aria-pressed={s.toLowerCase() === hex.toLowerCase()}
              style={vars({ '--sw': s })}
              onClick={() => apply(hex2hsv(s))}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

const accepts = (f: File, accept?: string) =>
  !accept ||
  accept.split(',').some((raw) => {
    const t = raw.trim().toLowerCase()
    return t.startsWith('.')
      ? f.name.toLowerCase().endsWith(t)
      : t.endsWith('/*')
        ? f.type.startsWith(t.slice(0, -1))
        : f.type === t
  })
const bytes = (n: number) =>
  n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`
let seq = 0

interface Entry {
  key: number
  file: File
  p: number
  status: 'ready' | 'uploading' | 'done' | 'error'
  error?: string
}
export type Uploader = (file: File, progress: (p: number) => void) => Promise<void>

export function FileUpload({
  label = 'Attachments',
  accept,
  multiple = true,
  maxSize = 10 * 1048576,
  upload,
  onFiles,
  onRemove,
}: ControlProps & {
  label?: string
  accept?: string
  multiple?: boolean
  maxSize?: number
  upload?: Uploader
  onFiles?: (files: File[]) => void
  onRemove?: (file: File) => void
}) {
  const [list, setList] = useState<Entry[]>([])
  const input = useRef<HTMLInputElement>(null),
    btn = useRef<HTMLButtonElement>(null)
  const patch = (key: number, e: Partial<Entry>) =>
    setList((l) => l.map((x) => (x.key === key ? { ...x, ...e } : x)))
  const add = (files: FileList | null) => {
    if (!files?.length) return
    const entries: Entry[] = [...files].map((file) => {
      const error = !accepts(file, accept)
        ? 'Wrong type'
        : file.size > maxSize
          ? `Over ${bytes(maxSize)}`
          : undefined
      return { key: ++seq, file, p: 0, status: error ? 'error' : upload ? 'uploading' : 'ready', error }
    })
    setList((l) => (multiple ? [...l, ...entries] : entries.slice(0, 1)))
    const good = entries.filter((e) => !e.error)
    if (good.length) {
      onFiles?.(good.map((e) => e.file))
      emit(btn.current, 'change')
    }
    if (upload)
      for (const e of good)
        upload(e.file, (p) => patch(e.key, { p })).then(
          () => patch(e.key, { status: 'done', p: 1 }),
          (err) =>
            patch(e.key, { status: 'error', error: err instanceof Error ? err.message : 'Upload failed' }),
        )
  }
  return (
    <div className="mv-c mv-up">
      <div className="mv-up-head">
        <span className="mv-up-title">
          <Paperclip aria-hidden />
          {label}
        </span>
        <button ref={btn} type="button" className="mv-up-btn" onClick={() => input.current?.click()}>
          <FileUp aria-hidden />
          Browse
        </button>
        <input
          ref={input}
          type="file"
          hidden
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            add(e.target.files)
            e.target.value = ''
          }}
        />
      </div>
      {list.length ? (
        <ul className="mv-up-list" aria-label={`${label} list`}>
          {list.map((e) => (
            <li key={e.key} data-status={e.status} style={vars({ '--p': e.p })}>
              <span className="mv-up-ext" aria-hidden>
                {e.file.name.split('.').pop()?.slice(0, 4) || 'file'}
              </span>
              <span className="mv-up-name">
                {e.file.name}
                <small>
                  {e.error ?? (e.status === 'uploading' ? `${Math.round(e.p * 100)}%` : bytes(e.file.size))}
                </small>
              </span>
              {e.status === 'uploading' && <span className="mv-up-bar" aria-hidden />}
              <button
                type="button"
                aria-label={`Remove ${e.file.name}`}
                onClick={() => {
                  setList((l) => l.filter((x) => x.key !== e.key))
                  onRemove?.(e.file)
                  btn.current?.focus()
                }}
              >
                <X aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mv-up-empty">No files yet. Up to {bytes(maxSize)} each.</p>
      )}
      <span role="status" className="mv-sr">
        {list.length ? `${list.length} file${list.length > 1 ? 's' : ''} attached` : ''}
      </span>
    </div>
  )
}

export function DropZone({
  label = 'Drop images here',
  accept = 'image/*',
  multiple = true,
  maxFiles = 8,
  onDrop,
}: ControlProps & {
  label?: string
  accept?: string
  multiple?: boolean
  maxFiles?: number
  onDrop?: (files: File[]) => void
}) {
  const [files, setFiles] = useState<{ key: number; file: File; url?: string }[]>([])
  const [over, setOver] = useState(false)
  const [rejected, setRejected] = useState(0)
  const depth = useRef(0),
    input = useRef<HTMLInputElement>(null),
    zone = useRef<HTMLDivElement>(null),
    urls = useRef<string[]>([])
  const hint = useId()
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), [])
  const take = (list: FileList | null) => {
    if (!list?.length) return
    const all = [...list],
      good = all.filter((f) => accepts(f, accept)).slice(0, multiple ? maxFiles : 1)
    setRejected(all.length - good.length)
    if (!good.length) return
    const next = good.map((file) => {
      const url = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined
      if (url) urls.current.push(url)
      return { key: ++seq, file, url }
    })
    setFiles((f) => (multiple ? [...f, ...next] : next).slice(-maxFiles))
    onDrop?.(good)
    emit(zone.current, 'change')
  }
  return (
    <div className="mv-c mv-drop" data-over={over || undefined} data-has={files.length > 0 || undefined}>
      <div
        ref={zone}
        className="mv-drop-zone"
        role="button"
        tabIndex={0}
        aria-describedby={hint}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            input.current?.click()
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault()
          depth.current++
          setOver(true)
        }}
        onDragOver={(e) => {
          e.preventDefault()
          e.dataTransfer.dropEffect = 'copy'
        }}
        onDragLeave={() => {
          if (--depth.current <= 0) {
            depth.current = 0
            setOver(false)
          }
        }}
        onDrop={(e) => {
          e.preventDefault()
          depth.current = 0
          setOver(false)
          take(e.dataTransfer.files)
        }}
      >
        {files.length ? (
          <span className="mv-drop-thumbs" aria-hidden>
            {files
              .slice(-4)
              .map((f) =>
                f.url ? (
                  <img key={f.key} src={f.url} alt="" />
                ) : (
                  <span key={f.key}>{f.file.name.split('.').pop()}</span>
                ),
              )}
            {files.length > 4 && <span>+{files.length - 4}</span>}
          </span>
        ) : (
          <span className="mv-drop-art" aria-hidden>
            <CloudUpload />
          </span>
        )}
        <b className="mv-drop-title">
          {over
            ? 'Drop it!'
            : files.length
              ? `${files.length} file${files.length > 1 ? 's' : ''} ready`
              : label}
        </b>
        <small id={hint}>{rejected ? `${rejected} skipped: wrong type` : 'or click to browse'}</small>
      </div>
      <input
        ref={input}
        type="file"
        hidden
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          take(e.target.files)
          e.target.value = ''
        }}
      />
    </div>
  )
}
