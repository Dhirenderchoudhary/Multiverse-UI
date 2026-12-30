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
  | 'star-shield'
  | 'adamantium-claws'
  | 'quantum-shrink'
  | 'hellfire-rider'
  | 'dark-vigilante'
  | 'solar-strength'
  | 'speed-force'
  | 'emerald-constructs'
  | 'amazon-warrior'
  | 'ocean-king'
  | 'chaos-carnival'
  | 'cosmic-tyrant'
  | 'absolute-zero'
  | 'poison-garden'
  | 'emerald-archer'
  | 'fear-toxin'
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
  | 'one-punch-man'
  | 'jojo'
  | 'fullmetal-alchemist'
  | 'sailor-moon'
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
