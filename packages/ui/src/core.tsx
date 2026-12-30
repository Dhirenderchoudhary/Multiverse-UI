'use client'
import { useState, type ReactNode, type MouseEventHandler } from 'react'
import { PowerSurface } from './interaction'
import type { EffectOptions } from './types'

export interface ButtonProps extends EffectOptions {
  children?: ReactNode
  onClick?: MouseEventHandler<HTMLButtonElement>
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
}
function Marks() {
  return (
    <svg className="mv-marks" viewBox="0 0 230 100" aria-hidden="true">
      <path d="M23 35 0 31 1 26ZM31 25 8 11 14 6ZM41 19 29 2 35 0ZM204 65 229 70 227 76ZM198 76 220 89 214 94ZM188 79 201 98 195 100Z" />
    </svg>
  )
}
export function ButtonFace({ children = 'Activate', onClick, disabled, type = 'button' }: ButtonProps) {
  return (
    <button type={type} className="mv-activate" onClick={onClick} disabled={disabled}>
      <Marks />
      <svg className="mv-bolt" aria-hidden="true" viewBox="0 0 22 30">
        <path
          d="M12 1H21L13 12H21L2 29L8 16H1Z"
          fill="#ffe528"
          stroke="black"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </svg>
      <span>{children}</span>
    </button>
  )
}
export function PowerButton({ children, onClick, type, disabled, ...options }: ButtonProps) {
  return (
    <PowerSurface options={options}>
      <ButtonFace {...{ onClick, type, disabled, children }} />
    </PowerSurface>
  )
}

export interface SwitchProps extends EffectOptions {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  label?: string
  disabled?: boolean
}
function ElectricLines() {
  return (
    <svg className="mv-electric" viewBox="0 0 216 110" aria-hidden="true">
      <g stroke="var(--mv-primary)" strokeWidth="2.4" fill="none" strokeLinejoin="miter">
        <path d="m9 60 18-11-3 7 18-9-5 8 19-2 14-20 22 8 27-18-1 6 24-22-5 12 10-2-3 15 22 20 18-13-1 8 20-8-11 10 16 4-17 1-11 6" />
        <path d="m24 76 16-10-1 9 24-6 22 13 17-7-6 14 12-4-2 13 29-23 26 5 14-8 17 9-7-10 12 2-6-7" />
        <path d="m58 39-6-15 12 4-6-17 16 18 6-8 8 12M140 77l14 18-2-8 14 4-9-13" strokeWidth="1.5" />
      </g>
    </svg>
  )
}
export function SwitchFace({
  checked,
  defaultChecked = true,
  onCheckedChange,
  label = 'Toggle power',
  disabled,
}: SwitchProps) {
  const [local, set] = useState(defaultChecked)
  const active = checked ?? local
  return (
    <button
      role="switch"
      aria-checked={active}
      aria-label={label}
      disabled={disabled}
      type="button"
      className="mv-switch"
      onClick={() => {
        set(!active)
        onCheckedChange?.(!active)
      }}
    >
      <ElectricLines />
      <span className="mv-rail">
        <span className="mv-lit">{active ? 'ON' : 'OFF'}</span>
        <span className="mv-knob">
          <svg aria-hidden="true" viewBox="0 0 24 28">
            <path d="M17 0 3 16H11L7 28 22 10H14Z" />
          </svg>
        </span>
      </span>
    </button>
  )
}
export function PowerSwitch({
  checked,
  defaultChecked,
  onCheckedChange,
  label,
  disabled,
  ...options
}: SwitchProps) {
  return (
    <PowerSurface options={options}>
      <SwitchFace {...{ checked, defaultChecked, onCheckedChange, label, disabled }} />
    </PowerSurface>
  )
}
export interface SliderProps extends EffectOptions {
  value?: number
  defaultValue?: number
  onValueChange?: (n: number) => void
  label?: string
  min?: number
  max?: number
  step?: number
  disabled?: boolean
}
export function SliderFace({
  value,
  defaultValue,
  onValueChange,
  label = 'Energy',
  min = 0,
  max = 100,
  step = 1,
  disabled,
}: SliderProps) {
  const [local, set] = useState(defaultValue ?? Math.round(min + (max - min) * 0.72))
  const n = Math.min(max, Math.max(min, value ?? local))
  const pct = ((n - min) / (max - min || 1)) * 100
  return (
    <label className="mv-energy">
      <span className="mv-track">
        <span className="mv-fill" style={{ width: pct + '%' }}>
          <span className="mv-orb">
            <i />
            <i />
            <i />
            <i />
          </span>
        </span>
        <input
          aria-label={label}
          type="range"
          {...{ min, max, step, disabled }}
          value={n}
          onChange={(e) => {
            set(e.target.valueAsNumber)
            onValueChange?.(e.target.valueAsNumber)
          }}
        />
      </span>
      <output>
        {n}
        {min === 0 && max === 100 ? '%' : ''}
      </output>
    </label>
  )
}
export function PowerSlider({
  value,
  defaultValue,
  onValueChange,
  label,
  min,
  max,
  step,
  disabled,
  ...options
}: SliderProps) {
  return (
    <PowerSurface options={options}>
      <SliderFace {...{ value, defaultValue, onValueChange, label, min, max, step, disabled }} />
    </PowerSurface>
  )
}
