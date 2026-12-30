import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import {
  ComicWord,
  PowerComponent,
  components,
  words,
  wordCode,
  wordSvg,
  resolve,
} from '@multiverse-ui/react'
import { emit } from '@multiverse-ui/react/effects'

const write = (name, code) => writeFileSync(new URL(name + '.tsx', import.meta.url), code)

export function verify({ snippet, settings, usePrefs }) {
  const styles = new URL(import.meta.resolve('@multiverse-ui/react/styles.css'))
  const css = readFileSync(styles, 'utf8')
  assert(css.includes('.mv-root') && css.includes('.mv-lettering'), 'Missing component styles')
  for (const match of css.matchAll(/@import\s*["']([^"']+)["']/g)) {
    createRequire(styles).resolve(match[1])
  }
  emit({ x: 0, y: 0 }, { power: 'speed-force' })
  assert.equal(new Set(components.map(({ id }) => id)).size, components.length)
  for (const [index, { id }] of components.entries()) {
    assert(renderToString(createElement(PowerComponent, { id })).includes('mv-root'), id)
    write('control-' + id, snippet(id, settings(usePrefs.getState(), index)))
  }
  for (const word of words) {
    assert(renderToString(createElement(ComicWord, { word: word.id })).includes('<svg'), word.id)
    assert(wordSvg(word).startsWith('<svg'), word.id)
    write(
      'word-' + word.id,
      wordCode(word, { color: '#f00044', speed: 1.3, size: 340 }, { sound: false, power: 'chakra' }),
    )
  }
  write('playground', snippet('toggle-switch', resolve({ power: 'speed-force', chaos: 'chakra' }), '#fefefe'))
  write(
    'effects',
    `import {emit} from '@multiverse-ui/react/effects'
import type {EffectOptions} from '@multiverse-ui/react'
const options: EffectOptions = { power: 'speed-force' }
emit({ x: 0, y: 0 }, options)`,
  )
  console.log('Rendered', components.length, 'controls and', words.length, 'animated words.')
}
