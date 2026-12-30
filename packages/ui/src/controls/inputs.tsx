import { useEffect, useId, useRef, useState } from 'react'
import { Check, Eye, EyeOff, Minus, Plus, Search, Star, X } from 'lucide-react'
import { clamp, emit, roving, useAnchor, useControllable, useShown, vars, type ControlProps } from './shared'

export function Checkbox({
  label = 'Activate shields',
  description = 'Blocks 99% of laser fire',
  checked,
  defaultChecked = false,
  indeterminate = false,
  disabled,
  onChange,
}: ControlProps & {
  label?: string
  description?: string
  checked?: boolean
  defaultChecked?: boolean
  indeterminate?: boolean
  disabled?: boolean
  onChange?: (checked: boolean) => void
}) {
  const [on, setOn] = useControllable(checked, defaultChecked, onChange)
  const ref = useRef<HTMLInputElement>(null),
    id = useId()
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate
  }, [indeterminate])
  return (
    <div className="mv-c mv-check" data-disabled={disabled || undefined}>
      <span className="mv-check-box">
        <input
          ref={ref}
          id={id}
          type="checkbox"
          className="mv-native"
          checked={on}
          disabled={disabled}
          aria-describedby={description ? `${id}d` : undefined}
          onChange={(e) => setOn(e.target.checked)}
        />
        <svg viewBox="0 0 24 24" aria-hidden>
          <path className="mv-check-tick" d="M4.5 12.5l5 5L21 5" pathLength={1} />
          <path className="mv-check-dash" d="M6 12h12" pathLength={1} />
        </svg>
      </span>
      <label htmlFor={id} className="mv-check-label">
        {label}
      </label>
      {description && (
        <small id={`${id}d`} className="mv-check-desc">
          {description}
        </small>
      )}
    </div>
  )
}

export interface Choice {
  value: string
  label: string
}
const SIDES: readonly Choice[] = [
  { value: 'hero', label: 'Hero' },
  { value: 'villain', label: 'Villain' },
  { value: 'anti', label: 'Anti-hero' },
]

export function RadioGroup({
  label = 'Choose your side',
  items = SIDES,
  value,
  defaultValue = items[0]?.value ?? '',
  name,
  onChange,
}: ControlProps & {
  label?: string
  items?: readonly Choice[]
  value?: string
  defaultValue?: string
  name?: string
  onChange?: (value: string) => void
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange)
  const auto = useId()
  return (
    <fieldset className="mv-c mv-radio">
      <legend>{label}</legend>
      <div className="mv-radio-row">
        {items.map((it) => (
          <label key={it.value} className="mv-radio-opt">
            <input
              type="radio"
              className="mv-native"
              name={name ?? auto}
              value={it.value}
              checked={v === it.value}
              onChange={() => setV(it.value)}
            />
            <span className="mv-radio-dot" aria-hidden />
            <span>{it.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const minLetters = (v: string) => (v.trim().length < 3 ? 'Needs at least 3 letters' : undefined)

export function TextInput({
  label = 'Hero name',
  hint = 'Printed on your trading card',
  value,
  defaultValue = '',
  maxLength = 24,
  required = true,
  validate = minLetters,
  onChange,
  onCommit,
}: ControlProps & {
  label?: string
  hint?: string
  value?: string
  defaultValue?: string
  maxLength?: number
  required?: boolean
  validate?: (v: string) => string | undefined
  onChange?: (v: string) => void
  onCommit?: (v: string) => void
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange)
  const [touched, setTouched] = useState(false)
  const id = useId()
  const err = touched ? validate(v) : undefined
  const commit = (el: HTMLInputElement) => {
    setTouched(true)
    if (!validate(el.value)) onCommit?.(el.value)
  }
  return (
    <div
      className="mv-c mv-text"
      data-invalid={err ? '' : undefined}
      data-valid={(touched && !err) || undefined}
    >
      <div className="mv-text-field">
        <input
          id={id}
          className="mv-text-input"
          value={v}
          placeholder=" "
          maxLength={maxLength}
          required={required}
          aria-invalid={!!err}
          aria-describedby={`${id}h`}
          autoComplete="off"
          onChange={(e) => setV(e.target.value)}
          onBlur={(e) => commit(e.target)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit(e.currentTarget)
          }}
        />
        <label htmlFor={id}>{label}</label>
        <Check className="mv-text-ok" aria-hidden />
      </div>
      <div className="mv-text-foot">
        <span id={`${id}h`} aria-live="polite">
          {err ?? hint}
        </span>
        <span aria-hidden>
          {v.length}/{maxLength}
        </span>
      </div>
    </div>
  )
}

const STRENGTH = ['Too short', 'Weak', 'Okay', 'Strong', 'Heroic'] as const
export function passwordScore(pw: string, minLength = 8) {
  if (pw.length < minLength) return 0
  return Math.min(
    4,
    1 +
      [
        /[a-z]/.test(pw) && /[A-Z]/.test(pw),
        /\d/.test(pw),
        /[^\w\s]/.test(pw),
        pw.length >= minLength + 4,
      ].filter(Boolean).length,
  )
}

export function PasswordInput({
  label = 'Secret identity',
  value,
  defaultValue = '',
  minLength = 8,
  onChange,
  onStrength,
}: ControlProps & {
  label?: string
  value?: string
  defaultValue?: string
  minLength?: number
  onChange?: (v: string) => void
  onStrength?: (score: number) => void
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange)
  const [shown, setShown] = useState(false)
  const [caps, setCaps] = useState(false)
  const id = useId()
  const s = passwordScore(v, minLength)
  return (
    <div className="mv-c mv-pw" data-score={s}>
      <label htmlFor={id} className="mv-pw-label">
        {label}
      </label>
      <div className="mv-pw-field">
        <input
          id={id}
          type={shown ? 'text' : 'password'}
          value={v}
          autoComplete="new-password"
          spellCheck={false}
          aria-describedby={`${id}s`}
          onChange={(e) => {
            const next = passwordScore(e.target.value, minLength)
            if (next !== s) {
              onStrength?.(next)
              if (next > s) emit(e.target, 'charge', { held: next / 4 })
            }
            setV(e.target.value)
          }}
          onKeyDown={(e) => setCaps(e.getModifierState('CapsLock'))}
          onKeyUp={(e) => setCaps(e.getModifierState('CapsLock'))}
          onBlur={() => setCaps(false)}
        />
        <button
          type="button"
          className="mv-pw-eye"
          aria-pressed={shown}
          aria-label="Show password"
          onClick={() => setShown(!shown)}
        >
          {shown ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        </button>
      </div>
      <div className="mv-pw-meter" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <i key={i} data-on={s >= i || undefined} />
        ))}
      </div>
      <p id={`${id}s`} className="mv-pw-msg" aria-live="polite">
        {caps ? 'Caps Lock is on' : v ? STRENGTH[s] : `At least ${minLength} characters`}
      </p>
    </div>
  )
}

const HEROES = [
  'Spider-Man',
  'Superman',
  'Storm',
  'Starfire',
  'Scarlet Witch',
  'Shazam',
  'Silver Surfer',
  'Wonder Woman',
  'Wolverine',
  'Batman',
  'Black Panther',
  'Goku',
  'Naruto',
  'Luffy',
  'Tanjiro',
  'Gojo',
  'Thor',
  'Hulk',
  'Flash',
  'Aquaman',
]
function mark(s: string, q: string) {
  const i = s.toLowerCase().indexOf(q),
    n = q.length
  return i < 0 || !n ? (
    s
  ) : (
    <>
      {s.slice(0, i)}
      <mark>{s.slice(i, i + n)}</mark>
      {s.slice(i + n)}
    </>
  )
}

export function SearchBar({
  items = HEROES,
  label = 'Search heroes',
  placeholder = 'Search heroes…',
  limit = 6,
  onSearch,
  onSelect,
}: ControlProps & {
  items?: readonly string[]
  label?: string
  placeholder?: string
  limit?: number
  onSearch?: (q: string) => void
  onSelect?: (item: string) => void
}) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const input = useRef<HTMLInputElement>(null),
    list = useRef<HTMLUListElement>(null)
  const id = useAnchor()
  const needle = q.trim().toLowerCase()
  const results = needle ? items.filter((i) => i.toLowerCase().includes(needle)).slice(0, limit) : []
  const expanded = open && results.length > 0
  useShown(list, expanded)
  const pick = (s: string) => {
    setQ(s)
    setOpen(false)
    setActive(-1)
    onSelect?.(s)
    emit(input.current, 'change')
  }
  return (
    <div className="mv-c mv-search" role="search">
      <div className="mv-search-field mv-anchor">
        <span className="mv-search-ico" aria-hidden>
          <Search />
        </span>
        <input
          ref={input}
          type="text"
          role="combobox"
          enterKeyHint="search"
          aria-label={label}
          placeholder={placeholder}
          value={q}
          autoComplete="off"
          spellCheck={false}
          aria-expanded={expanded}
          aria-controls={id}
          aria-autocomplete="list"
          aria-activedescendant={expanded && active >= 0 ? `${id}-${active}` : undefined}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
            setActive(-1)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(e) => {
            if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && results.length) {
              e.preventDefault()
              setOpen(true)
              setActive(
                active < 0
                  ? e.key === 'ArrowDown'
                    ? 0
                    : results.length - 1
                  : roving(e.key, active, results.length)!,
              )
            } else if (e.key === 'Enter') {
              const hit = expanded && active >= 0 ? results[active] : undefined
              if (hit) pick(hit)
              else {
                onSearch?.(q)
                setOpen(false)
                emit(input.current, 'change')
              }
            } else if (e.key === 'Escape') {
              e.preventDefault()
              if (expanded) setOpen(false)
              else setQ('')
            }
          }}
        />
        {q && (
          <button
            type="button"
            className="mv-search-clear"
            aria-label="Clear search"
            onClick={() => {
              setQ('')
              setActive(-1)
              input.current?.focus()
            }}
          >
            <X aria-hidden />
          </button>
        )}
      </div>
      <ul
        ref={list}
        id={id}
        role="listbox"
        popover="manual"
        aria-label={`${label} suggestions`}
        className="mv-float mv-search-list"
      >
        {results.map((r, i) => (
          <li
            key={r}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === active}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => pick(r)}
          >
            {mark(r, needle)}
          </li>
        ))}
      </ul>
      <span role="status" className="mv-sr">
        {expanded ? `${results.length} suggestions` : ''}
      </span>
    </div>
  )
}

export function Textarea({
  label = 'Battle log',
  placeholder = 'What went down out there?',
  value,
  defaultValue = '',
  maxLength = 200,
  rows = 3,
  onChange,
}: ControlProps & {
  label?: string
  placeholder?: string
  value?: string
  defaultValue?: string
  maxLength?: number
  rows?: number
  onChange?: (v: string) => void
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange)
  const id = useId(),
    left = maxLength - v.length
  return (
    <div
      className="mv-c mv-area"
      data-warn={left <= 20 || undefined}
      style={vars({ '--p': v.length / maxLength, '--rows': rows })}
    >
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        value={v}
        rows={rows}
        placeholder={placeholder}
        maxLength={maxLength}
        aria-describedby={`${id}c`}
        onChange={(e) => setV(e.target.value)}
      />
      <span className="mv-area-count">
        <svg viewBox="0 0 24 24" aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="9" pathLength={1} />
        </svg>
        <span aria-hidden>{left <= 20 ? left : ''}</span>
        <span id={`${id}c`} className="mv-sr">
          {left} characters left
        </span>
      </span>
    </div>
  )
}

const STEP_KEYS: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }
export function NumberStepper({
  label = 'Extra lives',
  min = 0,
  max = 99,
  step = 1,
  value,
  defaultValue = 3,
  onChange,
}: ControlProps & {
  label?: string
  min?: number
  max?: number
  step?: number
  value?: number
  defaultValue?: number
  onChange?: (v: number) => void
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange)
  const [draft, setDraft] = useState<string | null>(null)
  const [pop, setPop] = useState({ n: 0, d: 0 })
  const id = useId(),
    input = useRef<HTMLInputElement>(null),
    rep = useRef(0),
    cur = useRef(v)
  cur.current = v
  useEffect(() => () => clearTimeout(rep.current), [])
  const commit = (n: number) => {
    const c = clamp(Math.round(n / step) * step, min, max),
      d = c - cur.current
    if (c === min || c === max) clearTimeout(rep.current)
    if (!d) return
    cur.current = c
    setV(c)
    setPop((p) => ({ n: p.n + 1, d }))
    emit(input.current, 'change')
  }
  const bump = (k: number) => commit(cur.current + k * step)
  const hold = (k: number) => {
    bump(k)
    clearTimeout(rep.current)
    rep.current = window.setTimeout(function again() {
      bump(k)
      rep.current = window.setTimeout(again, 70)
    }, 420)
  }
  const flush = () => {
    if (draft === null) return
    const n = Number(draft)
    if (draft.trim() && Number.isFinite(n)) commit(n)
    setDraft(null)
  }
  const btn = (k: 1 | -1) => (
    <button
      type="button"
      tabIndex={-1}
      className="mv-step-btn"
      aria-label={`${k > 0 ? 'Increase' : 'Decrease'} ${label}`}
      disabled={k > 0 ? v >= max : v <= min}
      onPointerDown={(e) => {
        if (e.button) return
        e.preventDefault()
        hold(k)
      }}
      onPointerUp={() => clearTimeout(rep.current)}
      onPointerLeave={() => clearTimeout(rep.current)}
      onPointerCancel={() => clearTimeout(rep.current)}
      onClick={(e) => {
        if (e.detail === 0) bump(k)
      }}
    >
      {k > 0 ? <Plus aria-hidden /> : <Minus aria-hidden />}
    </button>
  )
  return (
    <div className="mv-c mv-step">
      <label htmlFor={id} className="mv-step-label">
        {label}
      </label>
      <div className="mv-step-row">
        {btn(-1)}
        <span className="mv-step-num">
          <input
            ref={input}
            id={id}
            role="spinbutton"
            inputMode="numeric"
            autoComplete="off"
            aria-valuenow={v}
            aria-valuemin={min}
            aria-valuemax={max}
            value={draft ?? String(v)}
            onChange={(e) => setDraft(e.target.value.replace(/[^\d.-]/g, ''))}
            onBlur={flush}
            onKeyDown={(e) => {
              const k = STEP_KEYS[e.key]
              if (k) {
                e.preventDefault()
                setDraft(null)
                bump(k)
              } else if (e.key === 'Home' || e.key === 'End') {
                e.preventDefault()
                setDraft(null)
                commit(e.key === 'Home' ? min : max)
              } else if (e.key === 'Enter') flush()
            }}
          />
          {pop.n > 0 && (
            <span key={pop.n} className="mv-step-pop" data-dir={pop.d > 0 ? 'up' : 'down'} aria-hidden>
              {pop.d > 0 ? `+${pop.d}` : pop.d}
            </span>
          )}
        </span>
        {btn(1)}
      </div>
    </div>
  )
}

export function OtpInput({
  length = 6,
  label = 'Enter the code we texted you',
  verify,
  onChange,
  onComplete,
}: ControlProps & {
  length?: number
  label?: string
  verify?: (code: string) => boolean | Promise<boolean>
  onChange?: (code: string) => void
  onComplete?: (code: string) => void
}) {
  const [digits, setDigits] = useState<string[]>(() => Array<string>(length).fill(''))
  const [status, setStatus] = useState<'idle' | 'checking' | 'ok' | 'bad'>('idle')
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const id = useId()
  const focus = (i: number) => refs.current[clamp(i, 0, length - 1)]?.focus()
  const update = (next: string[]) => {
    setDigits(next)
    const code = next.join('')
    onChange?.(code)
    if (code.length < length) {
      setStatus('idle')
      return
    }
    onComplete?.(code)
    if (!verify) {
      setStatus('ok')
      emit(refs.current[length - 1], 'release', { held: 1 })
      return
    }
    setStatus('checking')
    Promise.resolve(verify(code)).then((ok) => {
      setStatus(ok ? 'ok' : 'bad')
      emit(refs.current[length - 1], ok ? 'release' : 'destroy', { held: 1 })
      if (!ok)
        setTimeout(() => {
          setDigits(Array<string>(length).fill(''))
          setStatus('idle')
          focus(0)
        }, 700)
    })
  }
  const fill = (i: number, text: string) => {
    const chars = text
      .replace(/\D/g, '')
      .slice(0, length - i)
      .split('')
    if (!chars.length) return
    const next = [...digits]
    chars.forEach((c, k) => {
      next[i + k] = c
    })
    update(next)
    focus(i + chars.length)
  }
  return (
    <div className="mv-c mv-otp" data-status={status} role="group" aria-labelledby={id}>
      <span id={id} className="mv-otp-label">
        {label}
      </span>
      <div className="mv-otp-row">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el
            }}
            value={d}
            inputMode="numeric"
            autoComplete={i ? 'off' : 'one-time-code'}
            maxLength={length}
            aria-label={`Digit ${i + 1} of ${length}`}
            disabled={status === 'checking'}
            data-filled={d ? '' : undefined}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              if (e.target.value) fill(i, e.target.value)
              else {
                const n = [...digits]
                n[i] = ''
                update(n)
              }
            }}
            onPaste={(e) => {
              e.preventDefault()
              fill(i, e.clipboardData.getData('text'))
            }}
            onKeyDown={(e) => {
              if (e.key === 'Backspace' && !d && i) {
                e.preventDefault()
                const n = [...digits]
                n[i - 1] = ''
                update(n)
                focus(i - 1)
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                focus(i - 1)
              } else if (e.key === 'ArrowRight') {
                e.preventDefault()
                focus(i + 1)
              }
            }}
          />
        ))}
      </div>
      <span className="mv-otp-msg" role="status">
        {status === 'ok'
          ? 'Code accepted'
          : status === 'bad'
            ? 'Wrong code, try again'
            : status === 'checking'
              ? 'Checking…'
              : ''}
      </span>
    </div>
  )
}

const STAR_WORDS = ['No rating', 'Meh', 'Okay', 'Good', 'Great', 'Legendary']
export function StarRating({
  label = 'Rate this issue',
  max = 5,
  value,
  defaultValue = 3,
  readOnly,
  onChange,
}: ControlProps & {
  label?: string
  max?: number
  value?: number
  defaultValue?: number
  readOnly?: boolean
  onChange?: (v: number) => void
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange)
  const [hover, setHover] = useState(0)
  const name = useId()
  const shown = hover || v
  return (
    <fieldset className="mv-c mv-stars" disabled={readOnly} onPointerLeave={() => setHover(0)}>
      <legend>{label}</legend>
      <div className="mv-stars-row" data-hover={hover > 0 || undefined}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <label
            key={n}
            className="mv-star"
            data-on={n <= shown || undefined}
            style={vars({ '--i': n })}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setHover(n)
            }}
          >
            <input
              type="radio"
              className="mv-native"
              name={name}
              value={n}
              checked={v === n}
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              onChange={() => {
                setHover(0)
                setV(n)
              }}
            />
            <Star aria-hidden />
          </label>
        ))}
      </div>
      <span className="mv-stars-word" aria-hidden>
        {max === 5 ? STAR_WORDS[shown] : `${shown}/${max}`}
      </span>
    </fieldset>
  )
}
