export type Universe = 'marvel' | 'dc' | 'anime'
export type Power =
  | 'arc-reactor'
  | 'web-slinger'
  | 'mystic-portal'
  | 'thunder-god'
  | 'gamma-rage'
  | 'vibranium'
  | 'chaos-magic'
  | 'cosmic-infinity'
  | 'symbiote'
  | 'dark-vigilante'
  | 'solar-strength'
  | 'speed-force'
  | 'emerald-constructs'
  | 'amazon-warrior'
  | 'ocean-king'
  | 'chaos-carnival'
  | 'cosmic-tyrant'
  | 'chakra'
  | 'dragon-ball'
  | 'jujutsu-kaisen'
  | 'demon-slayer'
  | 'one-piece'
  | 'attack-on-titan'
  | 'bleach'
  | 'solo-leveling'
  | 'my-hero-academia'
  | 'chainsaw-man'
  | 'hunter-x-hunter'
  | 'classic-anime'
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
  size: number
  rounding: number
  chaos?: Power
}
export type EffectOptions = Partial<Settings>
export interface Gesture {
  x: number
  y: number
  vx?: number
  vy?: number
  held?: number
  phase?: 'press' | 'release' | 'trail' | 'charge' | 'hover' | 'destroy' | 'restore' | 'change'
  target?: HTMLElement
  combo?: number
  anchors?: [number, number][]
}
