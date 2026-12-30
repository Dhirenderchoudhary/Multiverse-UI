import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { wordCode, wordSvg } from '../../packages/ui/src/lettering/svg'
import { getWord, motions, words } from '../../packages/ui/src/lettering/words'

const required =
  'BOOM! POW! CRASH! THWACK! ZAP! WHOOSH! BAM! KABOOM! SNAP! CLANG! SMASH! BLAST! SWOOSH! CRACK! SLASH! ドン ゴゴゴ バン ズドン ザッ シュッ ドカーン パチパチ キラキラ ズバッ'.split(
    ' ',
  )

function balanced(xml: string) {
  const open: string[] = []
  for (const [, close, name, self] of xml.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) {
    if (self) continue
    if (!close) open.push(name)
    else if (open.pop() !== name) return false
  }
  return open.length === 0
}

it('ships every requested word plus a gallery of 50+', () => {
  expect(words.length).toBeGreaterThanOrEqual(50)
  expect(new Set(words.map((w) => w.id)).size).toBe(words.length)
  expect(words.map((w) => w.text)).toEqual(expect.arrayContaining(required))
})

it('renders each word as a standalone, well-formed, animatable svg', () => {
  for (const w of words) {
    const svg = wordSvg(w)
    const glyphs = [...w.text.normalize('NFD')].filter((c) => !/[\u3099\u309a]/.test(c)).length
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'), w.id).toBe(true)
    expect(balanced(svg), w.id).toBe(true)
    expect(svg, w.id).not.toMatch(/NaN|Infinity|undefined/)
    expect(svg.match(/class="mv-lettering-l"/g)?.length, w.id).toBe(glyphs)
    expect(svg).toContain(`data-motion="${w.motion}"`)
    expect(wordSvg(w)).toBe(svg)
  }
})

it('applies overrides safely and keeps ids unique per instance', () => {
  const boom = getWord('boom')
  const svg = wordSvg(boom, { color: '"><script>alert(1)</script>', id: 'a', size: 300 })
  expect(svg).not.toContain('<script>')
  expect(svg).toMatch(/ width="300" height="[\d.]+"/)
  expect(svg).toContain('id="a-0"')
  expect(svg).toContain('url(#a-shade)')
  expect(svg).not.toContain('id="boom-0"')
})

it('writes a component snippet with only the changed props', () => {
  const boom = getWord('boom')
  expect(wordCode(boom)).toContain('<ComicWord word="boom" />')
  expect(wordCode(boom, { color: boom.color, size: 320, speed: 1.5 })).toContain(
    '<ComicWord word="boom" size={320} speed={1.5} />',
  )
  expect(wordCode(boom, { color: '#123456' })).toContain('color="#123456"')
})

it('has an animation for every motion', () => {
  const css = readFileSync(new URL('../../packages/ui/src/lettering/motion.css', import.meta.url), 'utf8')
  for (const m of motions)
    expect(css.replace(/['"\s]/g, '')).toContain(`.mv-lettering-svg[data-motion=${m}]{`)
})
