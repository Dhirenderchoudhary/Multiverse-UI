import { anime, dc, marvel, specs } from './powers'
import { ids } from './powers/spec'
import type { EffectOptions, Power, Settings, Universe } from './types'

export const universes = { marvel: 'Marvel', dc: 'DC', anime: 'Anime' } as const
export const collections = {
  marvel: ids(marvel),
  dc: ids(dc),
  anime: ids(anime),
} as const
interface Theme {
  name: string
  primary: string
  secondary: string
  stiffness: number
  damping: number
  gravity: number
  duration: number
  tilt: number
}
export const themes = Object.fromEntries(
  Object.values(specs).map(({ id, name, primary, secondary, motion }) => [
    id,
    { name, primary, secondary, ...motion },
  ]),
) as Record<Power, Theme>
/** Corner radius each universe is drawn with unless a control asks for another. */
const corners: Record<Universe, number> = { marvel: 5, dc: 1, anime: 14 }
export function universeOf(power: Power): Universe {
  return (
    (Object.keys(collections) as Universe[]).find((u) =>
      (collections[u] as readonly Power[]).includes(power),
    ) ?? 'marvel'
  )
}
export function resolve(options: EffectOptions = {}): Settings {
  const power = options.power ?? collections[options.universe ?? 'marvel'][0]
  const universe = universeOf(power)
  const { name: _name, tilt: _tilt, ...character } = themes[power]
  return {
    ...character,
    particles: 32,
    intensity: 1,
    glow: 1,
    radius: 105,
    trail: 10,
    shake: 3,
    sound: false,
    volume: 0.35,
    reducedFlash: false,
    lettering: true,
    size: 1,
    rounding: corners[universe],
    ...options,
    power,
    universe,
  }
}
