import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { BatteryCharging, Plug, Zap } from 'lucide-react'
import { clamp, emit, fxOf, useControllable, useLive, vars, type ControlProps } from './shared'

export function ProgressBar({
  label = 'Charging suit',
  value = 64,
  max = 100,
  indeterminate = false,
  options,
}: ControlProps & { label?: string; value?: number; max?: number; indeterminate?: boolean }) {
  const p = clamp(value / max, 0, 1),
    id = useId()
  return (
    <div
      className="mv-c mv-bar"
      data-mv-fx={fxOf(options)}
      data-indeterminate={indeterminate || undefined}
      style={vars({ '--p': p })}
    >
      <div className="mv-bar-head">
        <span id={id}>{label}</span>
        {!indeterminate && <b>{Math.round(p * 100)}%</b>}
      </div>
      <div
        className="mv-bar-track"
        role="progressbar"
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={indeterminate ? undefined : value}
      >
        <span className="mv-bar-fill">
          <span className="mv-bar-tex" />
        </span>
      </div>
      <div className="mv-bar-ticks" aria-hidden>
        {Array.from({ length: 5 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
    </div>
  )
}

export function CircularProgress({
  label = 'Mission',
  value = 72,
  max = 100,
  size = 128,
  options,
}: ControlProps & { label?: string; value?: number; max?: number; size?: number }) {
  const p = clamp(value / max, 0, 1)
  return (
    <div
      className="mv-c mv-ring"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      data-mv-fx={fxOf(options)}
      style={vars({ '--p': p, '--size': `${size}px` })}
    >
      <svg viewBox="0 0 120 120" aria-hidden>
        <circle className="mv-ring-track" cx="60" cy="60" r="46" />
        <circle className="mv-ring-fill" cx="60" cy="60" r="46" pathLength={100} />
        <circle className="mv-ring-cut" cx="60" cy="60" r="46" pathLength={100} />
      </svg>
      <span className="mv-ring-num" aria-hidden>
        <b>{Math.round(p * 100)}</b>
        <small>%</small>
        <em>{label}</em>
      </span>
    </div>
  )
}

export function LoadingSpinner({
  label = 'Loading',
  size = 64,
  options,
}: ControlProps & { label?: string; size?: number }) {
  const fx = fxOf(options)
  return (
    <div className="mv-c mv-spin" role="status" data-mv-fx={fx} style={vars({ '--size': `${size}px` })}>
      <span className="mv-spin-art" aria-hidden>
        {fx === 'zap' ? (
          <Zap />
        ) : (
          Array.from({ length: fx === 'dust' ? 8 : fx === 'shatter' ? 4 : 2 }, (_, i) => (
            <i key={i} style={vars({ '--i': i })} />
          ))
        )}
      </span>
      <span className="mv-spin-label">
        {label}
        <i aria-hidden>.</i>
        <i aria-hidden>.</i>
        <i aria-hidden>.</i>
      </span>
    </div>
  )
}

export function EnergyMeter({
  label = 'Energy',
  max = 10,
  value,
  defaultValue = 7,
  cost = 3,
  regenMs = 900,
  actionLabel = 'Blast',
  onChange,
  onSpend,
}: ControlProps & {
  label?: string
  max?: number
  value?: number
  defaultValue?: number
  cost?: number
  regenMs?: number
  actionLabel?: string
  onChange?: (v: number) => void
  onSpend?: (cost: number) => void
}) {
  const [v, setV] = useControllable(value, defaultValue, onChange)
  const [ref, live] = useLive<HTMLDivElement>()
  const [deny, setDeny] = useState(false)
  const [aim, setAim] = useState(false)
  const btn = useRef<HTMLButtonElement>(null),
    id = useId()
  useEffect(() => {
    if (!live || v >= max || !regenMs) return
    const t = setTimeout(() => setV(Math.min(max, v + 1)), regenMs)
    return () => clearTimeout(t)
  }, [v, live, max, regenMs, setV])
  useEffect(() => {
    if (!deny) return
    const t = setTimeout(() => setDeny(false), 450)
    return () => clearTimeout(t)
  }, [deny])
  return (
    <div ref={ref} className="mv-c mv-nrg" data-full={v >= max || undefined} data-deny={deny || undefined}>
      <div className="mv-nrg-head">
        <Zap aria-hidden />
        <span id={id}>{label}</span>
        <b>
          {v}/{max}
        </b>
      </div>
      <div
        className="mv-nrg-pips"
        role="meter"
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={v}
      >
        {Array.from({ length: max }, (_, i) => (
          <i
            key={i}
            data-on={i < v || undefined}
            data-cost={(aim && i < v && i >= v - cost) || undefined}
            style={vars({ '--i': i, '--n': max })}
          />
        ))}
      </div>
      <button
        ref={btn}
        type="button"
        className="mv-nrg-btn"
        onPointerEnter={() => setAim(true)}
        onPointerLeave={() => setAim(false)}
        onFocus={() => setAim(true)}
        onBlur={() => setAim(false)}
        onClick={() => {
          if (v < cost) {
            setDeny(true)
            return
          }
          setV(v - cost)
          onSpend?.(cost)
          emit(btn.current, 'release', { held: cost / max })
        }}
      >
        {deny ? 'Recharging…' : actionLabel}
        <small>−{cost}</small>
      </button>
    </div>
  )
}

interface BatteryLike extends EventTarget {
  level: number
  charging: boolean
}
type BatteryNavigator = Navigator & { getBattery?: () => Promise<BatteryLike> }

export function BatteryIndicator({
  label = 'Suit battery',
  level = 62,
  charging,
  defaultCharging = false,
  device = false,
  onChargingChange,
}: ControlProps & {
  label?: string
  level?: number
  charging?: boolean
  defaultCharging?: boolean
  device?: boolean
  onChargingChange?: (charging: boolean) => void
}) {
  const [ch, setCh] = useControllable(charging, defaultCharging, onChargingChange)
  const [dev, setDev] = useState<{ level: number; charging: boolean } | null>(null)
  useEffect(() => {
    if (!device) return
    let b: BatteryLike | undefined,
      disposed = false
    const sync = () => b && setDev({ level: Math.round(b.level * 100), charging: b.charging })
    ;(navigator as BatteryNavigator).getBattery?.().then(
      (x) => {
        if (disposed) return
        b = x
        sync()
        b.addEventListener('levelchange', sync)
        b.addEventListener('chargingchange', sync)
      },
      () => {},
    )
    return () => {
      disposed = true
      b?.removeEventListener('levelchange', sync)
      b?.removeEventListener('chargingchange', sync)
    }
  }, [device])
  const lv = clamp(dev?.level ?? level, 0, 100),
    on = dev?.charging ?? ch
  const tier = lv <= 20 ? 'low' : lv <= 50 ? 'mid' : 'high'
  return (
    <div
      className="mv-c mv-batt"
      data-tier={tier}
      data-charging={on || undefined}
      style={vars({ '--p': lv / 100 })}
    >
      <div
        className="mv-batt-cell"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={lv}
        aria-valuetext={`${lv}%${on ? ', charging' : ''}`}
      >
        <span className="mv-batt-fill" />
        <span className="mv-batt-segs" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </span>
        {on && <BatteryCharging className="mv-batt-bolt" aria-hidden />}
      </div>
      <div className="mv-batt-meta">
        <b>{lv}%</b>
        <small>{on ? 'Charging' : lv <= 20 ? 'Low power!' : 'On battery'}</small>
        {!dev && (
          <button
            type="button"
            className="mv-batt-plug"
            aria-pressed={on}
            onClick={(e) => {
              setCh(!on)
              emit(e.currentTarget, on ? 'release' : 'charge', { held: lv / 100 })
            }}
          >
            <Plug aria-hidden />
            {on ? 'Unplug' : 'Plug in'}
          </button>
        )}
      </div>
    </div>
  )
}

export function SkeletonLoader({
  loading,
  delayMs = 1800,
  lines = 3,
  children,
  onLoaded,
}: ControlProps & {
  loading?: boolean
  delayMs?: number
  lines?: number
  children?: ReactNode
  onLoaded?: () => void
}) {
  const [inner, setInner] = useState(true)
  const [ref, live] = useLive<HTMLDivElement>()
  const busy = loading ?? inner
  useEffect(() => {
    if (loading !== undefined || !inner || !live) return
    const t = setTimeout(() => {
      setInner(false)
      onLoaded?.()
    }, delayMs)
    return () => clearTimeout(t)
  }, [loading, inner, live, delayMs])
  return (
    <div ref={ref} className="mv-c mv-skel" aria-busy={busy}>
      {busy ? (
        <div className="mv-skel-card" aria-hidden>
          <span className="mv-skel-av mv-skel-shine" />
          <span className="mv-skel-lines">
            {Array.from({ length: lines }, (_, i) => (
              <span key={i} className="mv-skel-shine" style={vars({ '--w': `${92 - i * 18}%` })} />
            ))}
          </span>
        </div>
      ) : (
        <div className="mv-skel-card mv-skel-real">
          {children ?? (
            <>
              <span className="mv-skel-av">MM</span>
              <span className="mv-skel-text">
                <b>Mika Moon</b>
                <span>Swung into issue #42 with a brand new suit and zero sleep.</span>
              </span>
            </>
          )}
        </div>
      )}
      {loading === undefined && !busy && (
        <button type="button" className="mv-skel-reload" onClick={() => setInner(true)}>
          Reload
        </button>
      )}
      <span role="status" className="mv-sr">
        {busy ? 'Loading content' : 'Content loaded'}
      </span>
    </div>
  )
}
