'use client'
import { useEffect, useState, useRef } from 'react'
import { Download, Dices, Link2, Maximize2, RotateCcw, Save, X, Trash2 } from 'lucide-react'
import {
  components,
  collections,
  emit,
  PowerComponent,
  resolve,
  universes,
  themes,
  type Power,
  type Universe,
  type Settings,
} from '@multiverse-ui/react'
import { powers, usePrefs, settings, snippet, universeKeys } from '../state'
import { Code, CopyAction, CopyPrompt, Tool, Modal } from '../Common'
import { agentPrompt } from '../prompt'
import { sliders, sliderKeys, configure, encode, playgroundUrl, type Config } from './config'
import './play.css'

function pick<T>(items: readonly T[]) {
  return items[Math.floor(Math.random() * items.length)]
}
const color = () =>
  '#' +
  Math.floor(Math.random() * 16777216)
    .toString(16)
    .padStart(6, '0')
function initial(prefs = usePrefs.getState()): Config {
  return {
    component: components[0].id,
    background: '#ffffff',
    options: resolve(settings(prefs)),
  }
}
export default function Playground() {
  const { set, presets } = usePrefs()
  const [c, change] = useState(() => initial(usePrefs.getInitialState()))
  const [saving, save] = useState(false)
  const [name, rename] = useState('')
  const [full, expand] = useState(false)
  const preview = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const { options: o, component, background } = c
  const entry = components.find((e) => e.id === component)!
  useEffect(() => {
    const load = () => change(configure(initial(), location.search))
    load()
    const unsubscribe = usePrefs.subscribe((next, prev) => {
      if (
        next.sound !== prev.sound ||
        next.intensity !== prev.intensity ||
        next.volume !== prev.volume ||
        next.reducedFlash !== prev.reducedFlash ||
        next.chaos !== prev.chaos
      ) {
        change((c) => ({
          ...c,
          options: {
            ...c.options,
            sound: next.sound,
            volume: next.volume,
            intensity: next.intensity,
            reducedFlash: next.reducedFlash,
            chaos: next.chaos,
          },
        }))
      }
    })
    const off = usePrefs.persist.onFinishHydration(load)
    window.addEventListener('popstate', load)
    return () => {
      window.removeEventListener('popstate', load)
      unsubscribe()
      off()
    }
  }, [])
  useEffect(() => {
    if (!full) return
    const exit = preview.current!.querySelector<HTMLElement>(':scope > .tool')!
    exit.focus()
    // Capture runs before the popup closes, so its Escape does not also leave fullscreen.
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open], :popover-open')) expand(false)
    }
    const keep = (e: FocusEvent) => {
      const el = e.target as Element
      if (!preview.current?.contains(el) && !el.closest('dialog')) exit.focus()
    }
    window.addEventListener('keydown', key, true)
    document.addEventListener('focusin', keep)
    return () => {
      window.removeEventListener('keydown', key, true)
      document.removeEventListener('focusin', keep)
      opener.current?.focus()
    }
  }, [full])
  function update(fields: Partial<Settings>) {
    change({ ...c, options: { ...o, ...fields } })
  }
  function choose(power: Power) {
    const { universe, primary, secondary, stiffness, damping, gravity, duration, rounding } = resolve({
      power,
    })
    const theme = { universe, power, primary, secondary, stiffness, damping, gravity, duration }
    update(universe === o.universe ? theme : { ...theme, rounding })
  }
  function randomize() {
    const power = pick(powers)
    change({
      ...c,
      options: resolve({
        power,
        primary: color(),
        secondary: color(),
        particles: Math.round(18 + Math.random() * 88),
        radius: Math.round(60 + Math.random() * 155),
        size: pick([0.85, 1, 1.15]),
        rounding: Math.round(Math.random() * 28),
        sound: o.sound,
        reducedFlash: o.reducedFlash,
        lettering: o.lettering,
        volume: o.volume,
        intensity: o.intensity,
      }),
    })
  }
  function savePreset() {
    const key = name.trim()
    if (!key) return
    set({ presets: { ...presets, [key]: encode(c) } })
    save(false)
    rename('')
  }
  function replay() {
    const el = preview.current!.querySelector<HTMLElement>('.mv-root')!
    const b = el.getBoundingClientRect()
    const box: [number, number] | undefined =
      b.width < 250 && b.height < 110 ? [b.width, b.height] : undefined
    emit({ x: b.x + b.width / 2, y: b.y + b.height / 2, phase: 'release', target: el, held: 620, box }, o)
  }
  const download = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(c, null, 2))
  const code = snippet(component, o, background)
  return (
    <div className="play">
      <div className="play-header">
        <h1>Playground</h1>
        <div className="flex items-center gap-2 flex-wrap">
          <Tool
            label="Reset"
            className="action"
            onClick={() => {
              change(initial())
              history.replaceState(null, '', '/playground')
            }}
          >
            <RotateCcw />
            Reset
          </Tool>
          <Tool label="Randomize" className="action" onClick={randomize}>
            <Dices />
            Randomize
          </Tool>
          <CopyAction icon={<Link2 />} text label="Share" get={() => playgroundUrl(c)} />
          <a download={component + '.json'} className="action" href={download}>
            <Download />
            JSON
          </a>
          <button className="action solid" onClick={() => save(true)}>
            <Save />
            Save preset
          </button>
        </div>
      </div>
      <div className="laboratory">
        <aside className="stack">
          {Object.keys(presets).length > 0 && (
            <div className="saved">
              {Object.keys(presets).map((k) => (
                <div key={k}>
                  <button onClick={() => change(configure(initial(), presets[k]))}>{k}</button>
                  <Tool
                    label={'Remove ' + k}
                    onClick={() => {
                      const rest = { ...presets }
                      delete rest[k]
                      set({ presets: rest })
                    }}
                  >
                    <Trash2 />
                  </Tool>
                </div>
              ))}
            </div>
          )}
          <label>
            Universe
            <select
              aria-label="Universe"
              value={o.universe}
              onChange={(e) => choose(collections[e.target.value as Universe][0])}
            >
              {universeKeys.map((u) => (
                <option key={u} value={u}>
                  {universes[u]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Power style
            <select
              aria-label="Power style"
              value={o.power}
              onChange={(e) => choose(e.target.value as Power)}
            >
              {collections[o.universe].map((p) => (
                <option key={p} value={p}>
                  {themes[p].name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Component
            <select
              aria-label="Component"
              value={component}
              onChange={(e) => change({ ...c, component: e.target.value as Config['component'] })}
            >
              {components.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Chaos mode
            <select
              aria-label="Chaos mode"
              value={o.chaos ?? ''}
              onChange={(e) => update({ chaos: (e.target.value as Power) || undefined })}
            >
              <option value="">Off</option>
              {powers.map((p) => (
                <option key={p} value={p}>
                  {themes[p].name}
                </option>
              ))}
            </select>
          </label>
          <div className="swatches">
            {(['primary', 'secondary', 'background'] as const).map((k) => (
              <label key={k}>
                {k}
                <input
                  type="color"
                  value={k === 'background' ? background : o[k]}
                  onChange={(e) =>
                    k === 'background'
                      ? change({ ...c, background: e.target.value })
                      : update({ [k]: e.target.value })
                  }
                />
              </label>
            ))}
          </div>
          <label>
            Interaction audio
            <input type="checkbox" checked={o.sound} onChange={(e) => update({ sound: e.target.checked })} />
          </label>
          <label>
            Reduced flashing
            <input
              type="checkbox"
              checked={o.reducedFlash}
              onChange={(e) => update({ reducedFlash: e.target.checked })}
            />
          </label>
          <label>
            Sound words
            <input
              type="checkbox"
              checked={o.lettering}
              onChange={(e) => update({ lettering: e.target.checked })}
            />
          </label>
          {sliderKeys.map((k) => {
            const [title, min, max, step] = sliders[k]
            return (
              <label key={k} className="tune">
                {title}
                <span>{o[k]}</span>
                <input
                  aria-label={title}
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={o[k]}
                  onChange={(e) => update({ [k]: e.target.valueAsNumber })}
                  onPointerUp={replay}
                />
              </label>
            )
          })}
        </aside>
        <div className="bench">
          <div className="flex justify-between items-center mb-3">
            <h2 className="page-title">{entry.name}</h2>
            <div className="tools">
              <Tool label="Replay animation" onClick={replay}>
                <RotateCcw />
              </Tool>
              <Tool ref={opener} label="Fullscreen preview" onClick={() => expand(true)}>
                <Maximize2 />
              </Tool>
            </div>
          </div>
          <div
            className={'stage studio' + (full ? ' full' : '')}
            data-large={o.size > 1 || undefined}
            style={{ backgroundColor: background }}
            ref={preview}
          >
            {full && (
              <Tool label="Exit fullscreen" className="action" onClick={() => expand(false)}>
                <X />
              </Tool>
            )}
            <PowerComponent key={component} id={component} {...o} />
          </div>
          <div className="play-header">
            <p className="note">
              {entry.hint} · {themes[o.power].name}
            </p>
            <div className="tools">
              <CopyAction text get={() => code} />
              <CopyPrompt
                text
                get={() => agentPrompt(code, { kind: 'component', entry, options: o, background })}
              />
            </div>
          </div>
          <Code code={code} />
        </div>
      </div>
      {saving && (
        <Modal title="Save preset" close={() => save(false)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              savePreset()
            }}
          >
            <label>
              Preset name
              <input
                maxLength={60}
                autoFocus
                type="text"
                required
                value={name}
                onChange={(e) => rename(e.target.value)}
              />
            </label>
            <button className="action solid" disabled={!name.trim()}>
              {Object.hasOwn(presets, name.trim()) ? 'Update' : 'Save'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  )
}
