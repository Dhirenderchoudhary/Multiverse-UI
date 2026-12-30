'use client'
import { useId, useMemo, useState, type ComponentPropsWithoutRef, type CSSProperties } from 'react'
import { emit } from '../effects'
import type { EffectOptions } from '../types'
import { art, wordSvg } from './svg'
import { getWord, type WordId } from './words'

export { words, getWord, type Word, type WordId } from './words'
export { wordSvg, wordCode, type SvgOptions } from './svg'

export interface ComicWordProps extends Omit<ComponentPropsWithoutRef<'button'>, 'color' | 'children'> {
  word: WordId
  /** Letter fill, any CSS color. Defaults to the word's own color. */
  color?: string
  /** Width in px. Omit to fill the container. */
  size?: number
  /** Animation speed multiplier. */
  speed?: number
  /** Replays the animation whenever this value changes. */
  play?: number
  /** Overrides for the burst emitted on click, or `false` for none. Defaults to the word's own power and colors. */
  effects?: EffectOptions | false
}

export function ComicWord({
  word,
  color,
  size,
  speed = 1,
  play = 0,
  effects = {},
  className,
  style,
  onClick,
  ...rest
}: ComicWordProps) {
  const w = getWord(word)
  const id = 'lettering' + useId().replace(/\W/g, '')
  const svg = useMemo(() => wordSvg(w, { color, id }), [w, color, id])
  const [hits, hit] = useState(0)
  return (
    <button
      type="button"
      aria-label={`Play ${w.text} (${w.means})`}
      {...rest}
      className={'mv-lettering' + (className ? ' ' + className : '')}
      style={{ ...style, width: size, '--mv-lettering-speed': speed } as CSSProperties}
      onClick={(e) => {
        hit(hits + 1)
        if (effects) {
          const b = e.currentTarget.getBoundingClientRect()
          emit(
            {
              x: e.detail ? e.clientX : b.x + b.width / 2,
              y: e.detail ? e.clientY : b.y + b.height / 2,
              phase: 'release',
            },
            {
              ...effects,
              power: effects.power ?? art[w.back].power,
              primary: effects.primary ?? color ?? w.color,
              secondary: effects.secondary ?? w.bg,
            },
          )
        }
        onClick?.(e)
      }}
    >
      <span
        key={play + '/' + hits}
        className="mv-lettering-art"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    </button>
  )
}
