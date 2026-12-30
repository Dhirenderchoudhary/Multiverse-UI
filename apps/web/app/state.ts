'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  collections,
  components,
  themes,
  universes,
  type Universe,
  type Power,
  universeOf,
  type EffectOptions,
} from '@multiverse-ui/react'

export const universeKeys = Object.keys(universes) as Universe[]
export const powers = Object.keys(themes) as Power[]
export const levels = { Off: 0, Low: 0.35, Medium: 0.7, High: 1, Cinematic: 1.55 }
export type Prefs = {
  universe: Universe
  power: 'mixed' | Power
  sound: boolean
  volume: number
  dark: boolean
  intensity: number
  reducedFlash: boolean
  chaos?: Power
  favorites: string[]
  presets: Record<string, string>
}
type Store = Prefs & { set: (patch: Partial<Prefs>) => void }
export const usePrefs = create<Store>()(
  persist(
    (set) => ({
      universe: 'marvel',
      power: 'mixed',
      intensity: 1,
      reducedFlash: false,
      sound: false,
      volume: 0.35,
      dark: false,
      favorites: [],
      presets: {},
      set,
    }),
    { name: 'multiverse.ui.v1', skipHydration: true },
  ),
)
/** What the gallery is showing. Kept while moving between pages, forgotten on a reload. */
export const useBrowse = create<{ category: string; search: string; faves: boolean }>()(() => ({
  category: 'All',
  search: '',
  faves: false,
}))
export function settings(s: Prefs, index = 0): EffectOptions {
  const { universe, sound, volume, intensity, chaos, reducedFlash } = s
  const list = collections[universe]
  const entry: Entry | undefined = components[index]
  const own =
    entry && 'signature' in entry && universeOf(entry.signature) === universe ? entry.signature : undefined
  return {
    universe,
    power: s.power === 'mixed' ? (own ?? list[index % list.length]) : s.power,
    sound,
    volume,
    intensity,
    chaos,
    reducedFlash,
  }
}
export type Entry = (typeof components)[number]
export function snippet(id: Entry['id'], options: EffectOptions, background?: string) {
  const name =
    id === 'primary-button'
      ? 'PowerButton'
      : id === 'toggle-switch'
        ? 'PowerSwitch'
        : id === 'range-slider'
          ? 'PowerSlider'
          : 'PowerComponent'
  const props = Object.entries(options)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `      ${k}=${typeof v === 'string' ? JSON.stringify(v) : '{' + v + '}'}`)
    .join('\n')
  const element = `<${name}${name === 'PowerComponent' ? ' id="' + id + '"' : ''}
${props}
    />`
  const output = background
    ? `<div style={{ background: "${background}", padding: 48 }}>
      ${element.replaceAll('\n', '\n  ')}
    </div>`
    : element
  return `"use client"

import { ${name} } from "@multiverse-ui/react"
import "@multiverse-ui/react/styles.css"

export default function Demo() {
  return (
    ${output}
  )
}`
}
