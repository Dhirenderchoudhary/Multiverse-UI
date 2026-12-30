import { useId } from 'react'
import { Sun, SunDim, Volume1, Volume2, VolumeX } from 'lucide-react'
import { useControllable, vars, type ControlProps } from './shared'

type Range = [number, number]

export function DualRangeSlider({
  label = 'Power level',
  min = 0,
  max = 100,
  step = 1,
  minGap = 5,
  value,
  defaultValue = [20, 75],
  format = String,
  onChange,
}: ControlProps & {
  label?: string
  min?: number
  max?: number
  step?: number
  minGap?: number
  value?: Range
  defaultValue?: Range
  format?: (n: number) => string
  onChange?: (v: Range) => void
}) {
  const [[lo, hi], setV] = useControllable(value, defaultValue, onChange)
  const pct = (n: number) => ((n - min) / (max - min)) * 100
  const id = useId()
  return (
    <div
      className="mv-c mv-dual"
      role="group"
      aria-labelledby={id}
      style={vars({ '--lo': pct(lo), '--hi': pct(hi) })}
    >
      <div className="mv-dual-head">
        <span id={id}>{label}</span>
        <output>
          {format(lo)} – {format(hi)}
        </output>
      </div>
      <div className="mv-dual-track">
        <span className="mv-dual-fill" aria-hidden />
        <span className="mv-dual-tip" data-k="lo" aria-hidden>
          {format(lo)}
        </span>
        <span className="mv-dual-tip" data-k="hi" aria-hidden>
          {format(hi)}
        </span>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={lo}
          aria-label={`${label} minimum`}
          aria-valuetext={format(lo)}
          data-top={lo > (min + max) / 2 || undefined}
          onChange={(e) => setV([Math.min(+e.target.value, hi - minGap), hi])}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={hi}
          aria-label={`${label} maximum`}
          aria-valuetext={format(hi)}
          onChange={(e) => setV([lo, Math.max(+e.target.value, lo + minGap)])}
        />
      </div>
      <div className="mv-dual-scale" aria-hidden>
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  )
}

export function VolumeSlider({
  label = 'Volume',
  value,
  defaultValue = 60,
  muted,
  defaultMuted = false,
  bars = 12,
  onChange,
  onMutedChange,
}: ControlProps & {
  label?: string
  value?: number
  defaultValue?: number
  muted?: boolean
  defaultMuted?: boolean
  bars?: number
  onChange?: (v: number) => void
  onMutedChange?: (muted: boolean) => void
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange)
  const [m, setM] = useControllable(muted, defaultMuted, onMutedChange)
  const level = m ? 0 : v
  const Icon = level === 0 ? VolumeX : level < 50 ? Volume1 : Volume2
  return (
    <div className="mv-c mv-vol" data-muted={m || undefined} style={vars({ '--v': level / 100 })}>
      <button
        type="button"
        className="mv-vol-mute"
        aria-pressed={m}
        aria-label={`Mute ${label.toLowerCase()}`}
        onClick={() => setM(!m)}
      >
        <Icon aria-hidden />
      </button>
      <div className="mv-vol-track">
        <span className="mv-vol-bars" aria-hidden>
          {Array.from({ length: bars }, (_, i) => (
            <i
              key={i}
              data-on={(i + 0.5) / bars < level / 100 || undefined}
              style={vars({ '--h': (i + 1) / bars, '--i': i })}
            />
          ))}
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={v}
          aria-label={label}
          aria-valuetext={m ? 'Muted' : `${v}%`}
          onChange={(e) => {
            setV(+e.target.value)
            if (m) setM(false)
          }}
        />
      </div>
      <output className="mv-vol-num">{m ? 'Mute' : v}</output>
    </div>
  )
}

export function BrightnessSlider({
  label = 'Brightness',
  value,
  defaultValue = 70,
  onChange,
}: ControlProps & { label?: string; value?: number; defaultValue?: number; onChange?: (v: number) => void }) {
  const [v, setV] = useControllable(value, defaultValue, onChange)
  return (
    <div className="mv-c mv-bright" style={vars({ '--v': v / 100 })}>
      <div className="mv-bright-panel" aria-hidden>
        <span>Pow!</span>
      </div>
      <div className="mv-bright-row">
        <SunDim className="mv-bright-lo" aria-hidden />
        <div className="mv-bright-track">
          <span className="mv-bright-sun" aria-hidden>
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} style={vars({ '--i': i })} />
            ))}
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={v}
            aria-label={label}
            aria-valuetext={`${v}%`}
            onChange={(e) => setV(+e.target.value)}
          />
        </div>
        <Sun className="mv-bright-hi" aria-hidden />
      </div>
    </div>
  )
}
