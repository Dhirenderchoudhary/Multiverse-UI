import { components, resolve, type Settings } from '@multiverse-ui/react'
import { powers, type Entry } from '../state'

export const sliders = {
  particles: ['Particle count', 0, 120, 1],
  duration: ['Duration (ms)', 200, 2400, 10],
  stiffness: ['Spring stiffness', 60, 1000, 1],
  damping: ['Spring damping', 3, 55, 1],
  glow: ['Glow', 0, 3, 0.05],
  radius: ['Explosion radius', 20, 350, 1],
  trail: ['Trail length', 0, 40, 1],
  gravity: ['Gravity', -900, 1600, 10],
  shake: ['Shake', 0, 14, 0.5],
  size: ['Component size', 0.5, 1.8, 0.05],
  rounding: ['Border radius', 0, 40, 1],
  intensity: ['Intensity', 0, 2, 0.05],
  volume: ['Volume', 0, 1, 0.01],
} as const
export const sliderKeys = Object.keys(sliders) as (keyof typeof sliders)[]
export type Config = { component: Entry['id']; background: string; options: Settings }
export function configure(start: Config, data: string | null): Config {
  const params = new URLSearchParams(data ?? '')
  const component = components.find((c) => c.id === params.get('component'))?.id ?? start.component
  const power = powers.find((p) => p === params.get('power')) ?? start.options.power
  const options =
    power === start.options.power
      ? { ...start.options }
      : resolve({
          power,
          sound: start.options.sound,
          volume: start.options.volume,
          reducedFlash: start.options.reducedFlash,
          lettering: start.options.lettering,
          intensity: start.options.intensity,
        })
  for (const k of sliderKeys) {
    const v = params.get(k),
      [, min, max] = sliders[k]
    if (v && Number.isFinite(+v)) options[k] = Math.max(min, Math.min(max, +v))
  }
  const color = (k: string, fallback: string) => {
    const raw = params.get(k)
    return raw && /^#[0-9a-f]{6}$/i.test(raw) ? raw : fallback
  }
  options.primary = color('primary', options.primary)
  options.secondary = color('secondary', options.secondary)
  if (params.has('chaos')) options.chaos = powers.find((p) => p === params.get('chaos'))
  for (const k of ['reducedFlash', 'sound', 'lettering'] as const)
    if (params.has(k)) options[k] = params.get(k) === 'true'
  return { component, background: color('background', start.background), options }
}
export function encode(c: Config) {
  const params = new URLSearchParams({ component: c.component, background: c.background })
  for (const [k, v] of Object.entries(c.options)) if (v !== undefined) params.set(k, String(v))
  if (!c.options.chaos) params.set('chaos', '')
  return params.toString()
}
export function playgroundUrl(c: Config) {
  return location.origin + '/playground?' + encode(c)
}
