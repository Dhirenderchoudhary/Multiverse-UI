'use client'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Check, CodeXml, Copy, Download, RotateCcw } from 'lucide-react'
import { ComicWord, wordCode, wordSvg, words, type EffectOptions, type Word } from '@multiverse-ui/react'
import { Tool } from './Common'
import './lettering.css'

const swatches = [
  '#f2412f',
  '#ff8a1f',
  '#ffd23f',
  '#2fc36b',
  '#3cc8e8',
  '#2f7fe6',
  '#8c5cf6',
  '#ff5c9e',
  '#fffaf0',
  '#16130f',
]
const langs = [
  ['all', 'All'],
  ['en', 'English'],
  ['ja', '日本語'],
] as const
type Look = { color?: string; size: number; speed: number }

function CopyTool({ label, get, children }: { label: string; get: () => string; children: ReactNode }) {
  const [status, update] = useState('')
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(get())
      update('Copied!')
    } catch {
      update('Copy failed')
    }
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => update(''), 1600)
  }
  return (
    <Tool label={label} onClick={copy}>
      {status === 'Copied!' ? <Check className="pop" /> : children}
      {status && (
        <span role="status" className="copied">
          {status}
        </span>
      )}
    </Tool>
  )
}

function Card({
  word,
  look,
  round,
  effects,
}: {
  word: Word
  look: Look
  round: number
  effects: EffectOptions
}) {
  const [play, replay] = useState(0)
  const svg = () =>
    wordSvg(word, look).replace(
      '</title>',
      `</title><style>.mv-lettering-svg{--mv-lettering-speed:${look.speed}}${process.env.MV_LETTERING_MOTION}</style>`,
    )
  function download() {
    const url = URL.createObjectURL(new Blob([svg()], { type: 'image/svg+xml' }))
    Object.assign(document.createElement('a'), { href: url, download: `${word.id}.svg` }).click()
    setTimeout(() => URL.revokeObjectURL(url))
  }
  return (
    <article className="lt-card">
      <div className="lt-stage">
        <ComicWord
          word={word.id}
          color={look.color}
          speed={look.speed}
          play={round + play}
          effects={effects}
        />
      </div>
      <div className="lt-foot">
        <div className="lt-name">
          <h2 lang={word.lang}>{word.text}</h2>
          <p>
            {word.lang === 'ja' && <i>{word.id} · </i>}
            {word.means}
          </p>
        </div>
        <div className="lt-tools">
          <Tool label={'Replay ' + word.text} onClick={() => replay(play + 1)}>
            <RotateCcw />
          </Tool>
          <CopyTool label="Copy SVG" get={svg}>
            <Copy />
          </CopyTool>
          <Tool label="Download SVG" onClick={download}>
            <Download />
          </Tool>
          <CopyTool label="Copy component code" get={() => wordCode(word, look, effects)}>
            <CodeXml />
          </CopyTool>
        </div>
      </div>
    </article>
  )
}

export default function Lettering({ options }: { options: EffectOptions }) {
  const [lang, setLang] = useState<'all' | Word['lang']>('all')
  const [look, setLook] = useState<Look>({ size: 280, speed: 1 })
  const [round, replayAll] = useState(0)
  const set = (patch: Partial<Look>) => setLook({ ...look, ...patch })
  const effects = options
  const shown = words.filter((w) => lang === 'all' || w.lang === lang)
  return (
    <section
      className="lt"
      aria-label="Comic Lettering"
      style={{ '--lt-size': look.size + 'px' } as CSSProperties}
    >
      <div className="lt-bar" role="toolbar" aria-label="Lettering controls">
        <div className="lt-seg" role="group" aria-label="Language">
          {langs.map(([key, name]) => (
            <button key={key} aria-pressed={lang === key} onClick={() => setLang(key)}>
              {name}
              <small>{key === 'all' ? words.length : words.filter((w) => w.lang === key).length}</small>
            </button>
          ))}
        </div>
        <div className="lt-colors" role="group" aria-label="Letter color">
          <button
            className="lt-swatch lt-auto"
            aria-pressed={!look.color}
            title="Original colors"
            aria-label="Original colors"
            onClick={() => set({ color: undefined })}
          />
          {swatches.map((c) => (
            <button
              key={c}
              className="lt-swatch"
              style={{ background: c }}
              aria-pressed={look.color === c}
              title={c}
              aria-label={'Color ' + c}
              onClick={() => set({ color: c })}
            />
          ))}
          <label
            className="lt-swatch lt-pick"
            title="Custom color"
            data-on={!!look.color && !swatches.includes(look.color)}
          >
            <input
              type="color"
              aria-label="Custom color"
              value={look.color ?? '#f2412f'}
              onChange={(e) => set({ color: e.target.value })}
            />
          </label>
        </div>
        <label className="lt-range">
          Size
          <input
            type="range"
            min={160}
            max={480}
            step={20}
            value={look.size}
            onChange={(e) => set({ size: e.target.valueAsNumber })}
          />
          <output>{look.size}px</output>
        </label>
        <label className="lt-range">
          Speed
          <input
            type="range"
            min={0.25}
            max={3}
            step={0.25}
            value={look.speed}
            onChange={(e) => set({ speed: e.target.valueAsNumber })}
          />
          <output>{look.speed}×</output>
        </label>
        <button className="action lt-replay" onClick={() => replayAll(round + 1)}>
          <RotateCcw />
          Replay all
        </button>
      </div>
      <div className="lt-grid">
        {shown.map((w) => (
          <Card key={w.id} word={w} look={look} round={round} effects={effects} />
        ))}
      </div>
    </section>
  )
}
