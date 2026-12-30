'use client'
import { useState } from 'react'
import Link from 'next/link'
import { components, PowerScene, PowerComponent, resolve } from '@multiverse-ui/react'
import { Code, GlobalPower } from '../Common'
import { toneOf } from '../Gallery'
import { agentPrompt } from '../prompt'
import { settings, snippet, usePrefs } from '../state'
import propMap from './component-props.json'
import './docs.css'
const usage = `"use client"

import { useState } from "react"
import { PowerButton, PowerSwitch, PowerSlider } from "@multiverse-ui/react"
import "@multiverse-ui/react/styles.css"

export default function Console() {
  const [on, setOn] = useState(false)
  const [level, setLevel] = useState(40)

  return (
    <div style={{ display: "grid", gap: 40 }}>
      <PowerSwitch universe="anime" power="chakra"
        checked={on} onCheckedChange={setOn} />
      <PowerSlider universe="dc" power="speed-force"
        value={level} onValueChange={setLevel} />
      <PowerButton universe="marvel" power="arc-reactor"
        disabled={!on} particles={level} intensity={0.8}
        sound={false} onClick={() => setLevel(100)}>
        Activate
      </PowerButton>
    </div>
  )
}`
const vanilla = `import { emit } from "@multiverse-ui/react/effects"

document.querySelector("button").addEventListener("click", event => {
  const rect = event.currentTarget.getBoundingClientRect()
  emit({
    x: event.detail ? event.clientX : rect.x + rect.width / 2,
    y: event.detail ? event.clientY : rect.y + rect.height / 2,
    phase: "release"
  }, { power: "mystic-portal", particles: 42 })
})`
const scene = `import { PowerScene } from "@multiverse-ui/react"

export function Checkout() {
  return (
    <PowerScene power="bleach" trigger="tap">
      <h2>Your order</h2>
      <p>Canvas tote, $38</p>
      <button type="button">Pay</button>
    </PowerScene>
  )
}`
const hit = `import { unleash } from "@multiverse-ui/react/effects"

const form = document.querySelector("form")
form.addEventListener("submit", (event) => {
  event.preventDefault()
  unleash(form, { power: "cosmic-infinity" })
})`
const props = [
  ['universe', 'marvel, dc or anime. Selects the default power.'],
  ['power', 'A collection ID. An explicit power determines its universe.'],
  ['primary, secondary', 'CSS hex colors for the control and its effects.'],
  ['size, rounding', 'Scale factor and corner radius in pixels. Each universe has its own default radius.'],
  ['lettering', 'Draws a sound word with each burst. On by default.'],
  ['particles, radius', 'Particle budget and explosion radius in CSS pixels.'],
  ['duration, trail', 'Animation duration in milliseconds and trail length.'],
  ['stiffness, damping', 'Higher stiffness returns faster. Higher damping reduces bounce.'],
  ['gravity', 'Vertical acceleration in pixels per second squared. Negative values rise.'],
  [
    'intensity, glow, shake',
    'Effect multiplier, glow multiplier and shake amplitude. Zero intensity turns off effects.',
  ],
  ['chaos', 'An optional second power ID that plays alongside the main effect.'],
  ['sound, volume', 'Opt in to synthesized audio after a gesture. Volume ranges from 0 to 1.'],
  ['reducedFlash', 'Limit high-contrast flashes independently of motion preferences.'],
  ['PowerButton', 'children, type, disabled and onClick. Defaults to a button outside form submission.'],
  ['PowerSwitch', 'checked or defaultChecked, label, disabled and onCheckedChange(boolean).'],
  ['PowerSlider', 'value or defaultValue, min, max, step, label, disabled and onValueChange(number).'],
  ['PowerComponent', 'Pass a registry id. See the example above for the selected control.'],
]
export default function Docs() {
  const s = usePrefs()
  const [index, choose] = useState(0)
  const entry = components[index],
    o = settings(s, index),
    code = snippet(entry.id, o)
  return (
    <section className="documentation">
      <aside>
        <h2>Documentation</h2>
        {[
          'Installation',
          'Components',
          'Controlled inputs',
          'Props',
          'Theming',
          'Scenes',
          'Vanilla JavaScript',
          'Accessibility',
        ].map((h) => (
          <a href={'#' + h.replaceAll(' ', '-')} key={h}>
            {h}
          </a>
        ))}
      </aside>
      <article>
        <h1>
          Quick <em>start</em>
        </h1>
        <p>Install the React package, import the stylesheet once, and copy a demo into your app.</p>
        <h2 id="Installation">Installation</h2>
        <p>
          Use React 19 and React DOM 19. The package includes styles and TypeScript declarations. Your package
          manager installs the icons and fonts.
        </p>
        <Code code="npm install @multiverse-ui/react" />
        <h2 id="Components">Components</h2>
        <p>
          Choose a component to try it here. To adjust the motion, open the{' '}
          <Link href={'/playground?component=' + entry.id + '&power=' + o.power}>playground</Link>.
        </p>
        <div className="stack">
          <label>
            Component
            <select value={index} onChange={(e) => choose(+e.target.value)}>
              {components.map((c, i) => (
                <option key={c.id} value={i}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <GlobalPower />
        <div className="stage" data-universe={o.universe} style={toneOf(o.power!)}>
          <PowerComponent key={entry.id} id={entry.id} {...o} />
        </div>
        <Code code={code} prompt={() => agentPrompt(code, { kind: 'component', entry, options: o })} />
        <h3 className="font-bold">{entry.name} props</h3>
        <p>
          {index < 3 ? (
            'Pass these props directly to the component.'
          ) : (
            <>
              Pass these fields in the <code>componentProps</code> object on <code>PowerComponent</code>.
            </>
          )}
        </p>
        <dl className="api-types">
          {Object.entries(propMap[entry.id]).map(([name, type]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                <code>{type}</code>
              </dd>
            </div>
          ))}
        </dl>
        <h2 id="Controlled-inputs">Controlled inputs</h2>
        <p>Enable the switch to unlock the button. Pressing it sets the slider to 100.</p>
        <Code code={usage} />
        <h2 id="Props">Props</h2>
        <p>Omit a setting to use the power's default. The selected power resolves to these values.</p>
        <Code code={JSON.stringify(resolve({ power: o.power }), null, 2)} />
        <dl>
          {props.map(([name, info]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{info}</dd>
            </div>
          ))}
        </dl>
        <h2 id="Theming">Theming</h2>
        <p>
          Use primary and secondary props to color both the control and canvas. Override the ink, paper and
          type in your own stylesheet. Wrap a custom control in PowerSurface to attach the same gesture
          handlers.
        </p>
        <Code
          code={`.my-app .mv-root {
  --mv-ink: #161327;
  --mv-paper: #fffaf1;
  --mv-face: system-ui, sans-serif;
  --mv-display: Impact, sans-serif;
}`}
        />
        <Code
          code={`import { PowerSurface } from "@multiverse-ui/react"

<PowerSurface options={{ power: "web-slinger", chaos: "speed-force" }}>
  <button type="button">Launch</button>
</PowerSurface>`}
        />
        <h2 id="Scenes">Scenes</h2>
        <p>
          Wrap any part of a page in PowerScene and the power hits the real elements inside. When it ends,
          each one is back in its place with its value intact. Press Pay to try the current power.
        </p>
        <PowerScene {...o} trigger="tap" className="stack">
          <b data-mv-piece>Your order</b>
          <span data-mv-piece>Canvas tote, $38</span>
          <button type="button" className="action solid" data-mv-piece>
            Pay
          </button>
        </PowerScene>
        <Code code={scene} />
        <p>
          The tap trigger runs on every click. The default, hold, runs when someone holds a button down or
          clicks a library button five times in a row. A new click or key press ends it immediately. Add
          data-mv-piece to choose which elements move. Without React, call unleash.
        </p>
        <Code code={hit} />
        <h2 id="Vanilla-JavaScript">Vanilla JavaScript</h2>
        <p>
          With a module bundler, import only the renderer. Mount a button before running this code.
          Coordinates are relative to the viewport.
        </p>
        <Code code={vanilla} />
        <h2 id="Accessibility">Accessibility</h2>
        <p>
          Give controls a descriptive label. Keep focus indicators visible. Use the native button, switch and
          range keyboard actions. The renderer respects reduced motion. Sound starts off. Choose reduced
          flashing or turn intensity off in Effect settings.
        </p>
        <p>
          Press / in the gallery to search. Press ⌘K or Ctrl K for the command menu. Escape dismisses a
          dialog.
        </p>
      </article>
    </section>
  )
}
