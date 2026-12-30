import { useEffect, useId, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { emit, useControllable, useLive, useReducedMotion, vars, type ControlProps } from './shared'

export function InteractiveCard({
  kicker = 'Featured universe',
  title = 'Earth-961',
  text = 'Gods, mutants and one very tired photographer.',
  tilt = 14,
  href,
  onClick,
}: ControlProps & {
  kicker?: string
  title?: string
  text?: string
  tilt?: number
  href?: string
  onClick?: (e: MouseEvent<HTMLElement>) => void
}) {
  const reduced = useReducedMotion()
  const move = (e: PointerEvent<HTMLElement>) => {
    if (reduced || e.pointerType === 'touch') return
    const el = e.currentTarget,
      r = el.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height
    el.style.setProperty('--rx', `${((0.5 - y) * tilt).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${((x - 0.5) * tilt).toFixed(2)}deg`)
    el.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`)
    el.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`)
  }
  const leave = (e: PointerEvent<HTMLElement>) => {
    for (const p of ['--rx', '--ry', '--gx', '--gy']) e.currentTarget.style.removeProperty(p)
  }
  const inner = (
    <>
      <span className="mv-card-art" aria-hidden>
        <span className="mv-card-planet" />
        <span className="mv-card-tag">961</span>
      </span>
      <span className="mv-card-body">
        <small>{kicker}</small>
        <b>{title}</b>
        <span>{text}</span>
      </span>
      <span className="mv-card-glare" aria-hidden />
    </>
  )
  return href ? (
    <a href={href} className="mv-c mv-card" onPointerMove={move} onPointerLeave={leave} onClick={onClick}>
      {inner}
    </a>
  ) : (
    <button
      type="button"
      className="mv-c mv-card"
      onPointerMove={move}
      onPointerLeave={leave}
      onClick={onClick}
    >
      {inner}
    </button>
  )
}

const STATS = [
  ['Speed', 99],
  ['Strength', 42],
  ['Wit', 77],
] as const

export function FlipCard({
  front,
  back,
  flipped,
  defaultFlipped = false,
  onFlip,
}: ControlProps & {
  front?: ReactNode
  back?: ReactNode
  flipped?: boolean
  defaultFlipped?: boolean
  onFlip?: (flipped: boolean) => void
}) {
  const [f, setF] = useControllable(flipped, defaultFlipped, onFlip)
  return (
    <button
      type="button"
      className="mv-c mv-flip"
      aria-pressed={f}
      onClick={(e) => {
        setF(!f)
        emit(e.currentTarget, 'change')
      }}
    >
      <span className="mv-flip-inner">
        <span className="mv-flip-face mv-flip-front" aria-hidden={f}>
          {front ?? (
            <>
              <span className="mv-flip-emblem">⚡</span>
              <b>The Blur</b>
              <small>Tap to flip</small>
            </>
          )}
        </span>
        <span className="mv-flip-face mv-flip-back" aria-hidden={!f}>
          {back ?? (
            <>
              <b>Stats</b>
              {STATS.map(([k, n]) => (
                <span key={k} className="mv-flip-stat" style={vars({ '--n': n / 100 })}>
                  <span>{k}</span>
                  <i />
                  <em>{n}</em>
                </span>
              ))}
            </>
          )}
        </span>
      </span>
    </button>
  )
}

export interface AccordionItem {
  title: string
  content: ReactNode
}
const FAQ: readonly AccordionItem[] = [
  { title: 'Can I fly?', content: 'Only after the cape passes inspection. Safety first, then glory.' },
  { title: 'Is the suit washable?', content: 'Cold cycle, no bleach, never next to a radioactive spider.' },
  { title: 'Who pays for damages?', content: 'Your insurance. Read the fine print in issue #7.' },
]

export function Accordion({
  items = FAQ,
  multiple = false,
  defaultOpen = 0,
  onToggle,
}: ControlProps & {
  items?: readonly AccordionItem[]
  multiple?: boolean
  defaultOpen?: number | null
  onToggle?: (index: number, open: boolean) => void
}) {
  const name = useId()
  return (
    <div className="mv-c mv-acc">
      {items.map((it, i) => (
        <details
          key={i}
          name={multiple ? undefined : name}
          open={i === defaultOpen}
          style={vars({ '--i': i })}
          onToggle={(e) => {
            const o = e.currentTarget.open
            onToggle?.(i, o)
            if (o) emit(e.currentTarget, 'change')
          }}
        >
          <summary>
            <span>{it.title}</span>
            <ChevronDown aria-hidden />
          </summary>
          <div className="mv-acc-body">{it.content}</div>
        </details>
      ))}
    </div>
  )
}

export interface Slide {
  title: string
  text?: string
  image?: string
  alt?: string
}
const SLIDES: readonly Slide[] = [
  { title: 'Issue #1', text: 'The spark' },
  { title: 'Issue #2', text: 'The fall' },
  { title: 'Issue #3', text: 'The comeback' },
  { title: 'Issue #4', text: 'The finale' },
]

export function Carousel({
  label = 'Featured issues',
  slides = SLIDES,
  interval = 4000,
  onChange,
}: ControlProps & {
  label?: string
  slides?: readonly Slide[]
  interval?: number
  onChange?: (index: number) => void
}) {
  const track = useRef<HTMLUListElement>(null)
  const [ref, live] = useLive<HTMLElement>()
  const reduced = useReducedMotion()
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(interval > 0)
  const [hold, setHold] = useState(false)
  const n = slides.length
  const go = (k: number) => {
    const t = track.current
    if (t) t.scrollTo({ left: ((k + n) % n) * t.clientWidth, behavior: reduced ? 'auto' : 'smooth' })
  }
  useEffect(() => {
    if (!playing || hold || !live || reduced || !interval) return
    const t = setTimeout(() => go(i + 1), interval)
    return () => clearTimeout(t)
  })
  return (
    <section
      ref={ref}
      className="mv-c mv-car"
      aria-roledescription="carousel"
      aria-label={label}
      onPointerEnter={() => setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHold(false)
      }}
    >
      <ul
        ref={track}
        className="mv-car-track"
        aria-live={playing && !hold ? 'off' : 'polite'}
        onScroll={(e) => {
          const t = e.currentTarget,
            k = Math.round(t.scrollLeft / Math.max(1, t.clientWidth))
          if (k !== i && k < n) {
            setI(k)
            onChange?.(k)
            emit(t, 'change')
          }
        }}
      >
        {slides.map((s, k) => (
          <li
            key={k}
            className="mv-car-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`${k + 1} of ${n}`}
            aria-hidden={k !== i}
            inert={k !== i}
            style={vars({ '--index': k })}
          >
            {s.image ? (
              <img src={s.image} alt={s.alt ?? ''} />
            ) : (
              <span className="mv-car-art" aria-hidden>
                #{k + 1}
              </span>
            )}
            <span className="mv-car-cap">
              <b>{s.title}</b>
              {s.text && <span>{s.text}</span>}
            </span>
          </li>
        ))}
      </ul>
      <div className="mv-car-bar">
        <button type="button" aria-label="Previous slide" onClick={() => go(i - 1)}>
          <ChevronLeft aria-hidden />
        </button>
        <span className="mv-car-dots">
          {slides.map((_, k) => (
            <button
              key={k}
              type="button"
              aria-label={`Show slide ${k + 1}`}
              aria-current={k === i || undefined}
              onClick={() => go(k)}
            />
          ))}
        </span>
        {interval > 0 && (
          <button
            type="button"
            aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
            onClick={() => setPlaying(!playing)}
          >
            {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
          </button>
        )}
        <button type="button" aria-label="Next slide" onClick={() => go(i + 1)}>
          <ChevronRight aria-hidden />
        </button>
      </div>
    </section>
  )
}

function Scene({ inked }: { inked: boolean }) {
  return (
    <span className="mv-scene" data-inked={inked || undefined}>
      <span className="mv-scene-sun" />
      <span className="mv-scene-city">
        {[52, 78, 40, 92, 60, 70].map((h, i) => (
          <i key={i} style={vars({ '--h': `${h}%` })} />
        ))}
      </span>
      <span className="mv-scene-pow">Ka-pow!</span>
    </span>
  )
}

export function ImageReveal({
  label = 'Reveal the colors',
  before,
  after,
  beforeAlt = 'Pencil sketch',
  afterAlt = 'Inked and colored',
  value,
  defaultValue = 50,
  onChange,
}: ControlProps & {
  label?: string
  before?: string
  after?: string
  beforeAlt?: string
  afterAlt?: string
  value?: number
  defaultValue?: number
  onChange?: (v: number) => void
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange)
  return (
    <div className="mv-c mv-reveal" style={vars({ '--pos': `${v}%` })}>
      <div className="mv-reveal-layer">
        {before ? <img src={before} alt={beforeAlt} /> : <Scene inked={false} />}
      </div>
      <div className="mv-reveal-layer mv-reveal-after">
        {after ? <img src={after} alt={afterAlt} /> : <Scene inked />}
      </div>
      <span className="mv-reveal-tag" data-side="l" aria-hidden>
        Pencils
      </span>
      <span className="mv-reveal-tag" data-side="r" aria-hidden>
        Colors
      </span>
      <span className="mv-reveal-handle" aria-hidden>
        <ChevronLeft />
        <ChevronRight />
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={v}
        aria-label={label}
        aria-valuetext={`${100 - v}% colored`}
        onChange={(e) => setV(+e.target.value)}
      />
    </div>
  )
}

export type Presence = 'online' | 'away' | 'busy' | 'offline'
export function Avatar({
  name = 'Mira Vale',
  caption = 'Squad leader',
  src,
  status = 'online',
  size = 84,
  onClick,
}: ControlProps & {
  name?: string
  caption?: string
  src?: string
  status?: Presence
  size?: number
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void
}) {
  const [broken, setBroken] = useState(false)
  const initials = name
    .split(/[\s-]+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  const pic = (
    <span className="mv-av-pic" role="img" aria-label={`${name}, ${status}`}>
      {src && !broken ? (
        <img src={src} alt="" onError={() => setBroken(true)} />
      ) : (
        <span className="mv-av-initials" aria-hidden>
          {initials}
        </span>
      )}
      <span className="mv-av-status" aria-hidden />
    </span>
  )
  return (
    <div className="mv-c mv-av" data-status={status} style={vars({ '--size': `${size}px` })}>
      {onClick ? (
        <button type="button" className="mv-av-btn" onClick={onClick}>
          {pic}
        </button>
      ) : (
        pic
      )}
      <span className="mv-av-meta">
        <b>{name}</b>
        <small>{caption}</small>
      </span>
    </div>
  )
}

export function Badge({
  label = 'New!',
  count,
  max = 99,
  variant = 'burst',
}: ControlProps & { label?: string; count?: number; max?: number; variant?: 'burst' | 'pill' | 'tag' }) {
  const text = count === undefined ? label : count > max ? `${max}+` : String(count)
  return (
    <span className="mv-c mv-badge" data-variant={variant}>
      {variant === 'burst' && <span className="mv-badge-rays" aria-hidden />}
      <span key={text} className="mv-badge-text">
        {text}
      </span>
    </span>
  )
}
