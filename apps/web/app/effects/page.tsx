'use client'
import { useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { CopyAction, CopyPrompt, GlobalPower, Tool } from '../Common'
import { Intro, UniverseBar, toneOf } from '../Gallery'
import { agentPrompt } from '../prompt'
import { usePrefs, settings } from '../state'
import { collections, emit, resolve, themes, words, type Settings } from '@multiverse-ui/react'
import { RotateCcw, Sparkles, Type } from 'lucide-react'

const Lettering = dynamic(() => import('../Lettering'))
function EffectCard({ index: i, options: o }: { index: number; options: Settings }) {
  const trigger = useRef<HTMLButtonElement>(null)
  const { name } = themes[o.power]
  const code = `import { emit } from '@multiverse-ui/react/effects'

const options = ${JSON.stringify(o, null, 2)}
const button = document.querySelector('button[data-effect="${o.power}"]') ?? document.querySelector('button')
button?.addEventListener('click', event => {
  const box = button.getBoundingClientRect()
  emit({
    x: event.detail ? event.clientX : box.left + box.width / 2,
    y: event.detail ? event.clientY : box.top + box.height / 2,
    target: button,
    phase: 'release'
  }, options)
})`
  return (
    <article className="demo">
      <button
        ref={trigger}
        className="stage w-full"
        data-universe={o.universe}
        style={toneOf(o.power)}
        aria-label={'Play ' + name}
        onClick={(e) => {
          const el = e.currentTarget,
            b = el.getBoundingClientRect()
          emit(
            {
              x: e.detail ? e.clientX : b.x + b.width / 2,
              y: e.detail ? e.clientY : b.y + b.height / 2,
              target: el,
              phase: 'release',
            },
            o,
          )
        }}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="120"
          height="120"
          viewBox="-60 -60 120 120"
          aria-hidden="true"
          style={{ filter: 'drop-shadow(0 0 5px ' + o.secondary + ')' }}
        >
          {Array.from({ length: i + 5 }, (_, j) => (
            <path
              key={j}
              d={
                ['M0-47 7-33 0-6 -7-33Z', 'M0-50 4-25 17-35 1-6 -4-17 -8-14Z', 'M0-45Q26-21 0-6Q-9-27 0-45Z'][
                  i % 3
                ]
              }
              transform={'rotate(' + (360 * j) / (i + 5) + ')'}
              fill={j % 2 ? o.primary : o.secondary}
              stroke="#1a1721"
              strokeWidth="1.6"
            />
          ))}
          <circle r={10 + (i % 4)} fill={o.primary} stroke="black" strokeWidth="2" />
        </svg>
      </button>
      <div className="caption">
        <div>
          <h2>{name}</h2>
          <p>Click anywhere to trigger</p>
        </div>
        <div className="tools">
          <Tool label="Replay animation" onClick={() => trigger.current?.click()}>
            <RotateCcw />
          </Tool>
          <CopyAction get={() => code} />
          <CopyPrompt
            get={() => agentPrompt(code, { kind: 'effect', options: o, svg: trigger.current!.innerHTML })}
          />
        </div>
      </div>
    </article>
  )
}

export default function Effects() {
  const [mode, set] = useState('Comic Lettering')
  const s = usePrefs()
  return (
    <>
      <Intro title="Visual" accent="Effects">
        <p>Trigger a burst or animate a word.</p>
        <div className="counts">
          <Type />
          {words.length} animated words <span />
          <Sparkles />
          {Object.keys(themes).length} power effects
        </div>
      </Intro>
      <UniverseBar />
      <div className="filters">
        <div className="categories">
          {['Comic Lettering', 'Standalone effects'].map((title) => (
            <button key={title} aria-pressed={title === mode} onClick={() => set(title)}>
              {title}
            </button>
          ))}
        </div>
        <GlobalPower />
      </div>
      {mode === 'Comic Lettering' ? (
        <Lettering options={{ ...settings(s), power: s.power === 'mixed' ? undefined : s.power }} />
      ) : (
        <section className="grid-cards">
          {collections[s.universe].map((power, i) =>
            s.power === 'mixed' || s.power === power ? (
              <EffectCard key={power} index={i} options={resolve({ ...settings(s), power })} />
            ) : null,
          )}
        </section>
      )}
    </>
  )
}
