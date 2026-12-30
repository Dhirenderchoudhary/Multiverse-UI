'use client'
import { useState } from 'react'
import dynamic from 'next/dynamic'
import { CopyAction, GlobalPower, Tool } from '../Common'
import { Intro, UniverseBar } from '../Gallery'
import { usePrefs, settings } from '../state'
import { collections, emit, resolve, themes, words } from '@multiverse-ui/react'
import { RotateCcw, Sparkles, Type } from 'lucide-react'

const Lettering = dynamic(() => import('../Lettering'))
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
          {collections[s.universe]
            .filter((p) => s.power === 'mixed' || s.power === p)
            .map((power, i) => {
              const o = resolve({ ...settings(s), power })
              const code = `import { emit } from '@multiverse-ui/react/effects'

document.querySelector('button').addEventListener('click', event => {
  emit({ x: event.clientX, y: event.clientY, phase: 'release' },
    ${JSON.stringify(o, null, 2)})
})`
              return (
                <article key={power} className="demo">
                  <button
                    className="stage w-full"
                    aria-label={'Play ' + themes[power].name}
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
                            [
                              'M0-47 7-33 0-6 -7-33Z',
                              'M0-50 4-25 17-35 1-6 -4-17 -8-14Z',
                              'M0-45Q26-21 0-6Q-9-27 0-45Z',
                            ][i % 3]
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
                      <h2>{themes[power].name}</h2>
                      <p>Click anywhere to trigger</p>
                    </div>
                    <div className="tools">
                      <Tool
                        label="Replay animation"
                        onClick={(e) => e.currentTarget.closest('article')!.querySelector('button')!.click()}
                      >
                        <RotateCcw />
                      </Tool>
                      <CopyAction get={() => code} />
                    </div>
                  </div>
                </article>
              )
            })}
        </section>
      )}
    </>
  )
}
