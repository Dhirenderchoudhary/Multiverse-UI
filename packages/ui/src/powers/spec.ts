import type { Cue } from '../audio'
import type { Look } from '../lettering/words'

/** What the loose particles of a burst look like. */
export type Mode =
  'smoke' | 'stone' | 'spark' | 'flame' | 'chip' | 'bubble' | 'ink' | 'dust' | 'star' | 'confetti' | 'leaf'
/** How a control breaks or reacts when it is hit. */
export type Fx = 'slash' | 'dust' | 'shatter' | 'zap'

export interface Spec {
  name: string
  primary: string
  secondary: string
  /** The spring a control moves with, the pull on its particles, the burst length in ms and the lean in degrees. */
  motion: { stiffness: number; damping: number; gravity: number; duration: number; tilt: number }
  particle: Mode
  /** A recipe in `audio.ts`. */
  sound: Cue
  impact: Fx
  /** The sound effect word, and how its letters are set. DC words sit on a flat card, so they need no look. */
  word: readonly [text: string, look?: Look]
}
export interface Entry<Id extends string> extends Spec {
  id: Id
}
export const power = <const Id extends string>(id: Id, spec: Spec): Entry<Id> => ({ id, ...spec })

export const ids = <const T extends readonly { id: string }[]>(list: T) =>
  list.map((p) => p.id) as unknown as { readonly [I in keyof T]: T[I]['id'] }
