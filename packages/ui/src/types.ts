import type { anime, dc, marvel } from './powers'

export type Universe = 'marvel' | 'dc' | 'anime'
export type Power = (typeof marvel | typeof dc | typeof anime)[number]['id']
export interface Settings {
  universe: Universe
  power: Power
  primary: string
  secondary: string
  intensity: number
  particles: number
  duration: number
  stiffness: number
  damping: number
  glow: number
  radius: number
  trail: number
  gravity: number
  shake: number
  sound: boolean
  volume: number
  reducedFlash: boolean
  /** Shows the power's sound effect word when a button lands. */
  lettering: boolean
  size: number
  rounding: number
  chaos?: Power
}
export type EffectOptions = Partial<Settings>
export interface Gesture {
  /** How far the control is above its place when the blow lands, in pixels. The word clears it. */
  rise?: number
  /** One part of a larger control was hit. The burst is smaller, stays behind it and has no word. */
  calm?: boolean
  /** The big moment of an object. Inside a `PowerScene` it hits the whole scene. */
  finale?: boolean
  x: number
  y: number
  vx?: number
  vy?: number
  held?: number
  phase?: 'press' | 'release' | 'trail' | 'charge' | 'hover' | 'destroy' | 'restore' | 'change'
  target?: HTMLElement
  combo?: number
  anchors?: [number, number][]
  /** Width and height of the control the burst should surround. Also places the sound effect word. */
  box?: [number, number]
}
