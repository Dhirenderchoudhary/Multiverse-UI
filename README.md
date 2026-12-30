# Multiverse UI

Every interaction has a superpower.

[Dhirender Choudhary](https://github.com/Dhirenderchoudhary) · [MIT license](LICENSE)

Multiverse UI pairs React controls with procedural motion, Canvas effects, and animated SVG lettering. Explore 77 controls, 41 power collections, and 58 animated words in the gallery. Use the standalone effects entry in a browser bundle without React.

![The gallery with a power button, lightning switch, and energy slider](docs/gallery.png)

## Run the gallery

Use Node.js 22.18 or later and the pnpm version pinned in [package.json](package.json).

```sh
git clone https://github.com/Dhirenderchoudhary/Multiverse-UI.git
cd Multiverse-UI
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Open [the gallery](http://localhost:3000). Choose a universe and a power, then try a control. Press `/` to search or `Ctrl K` or `⌘ K` to open the command menu.

- **Gallery** compares controls across universes and generates React examples.
- **Effects** exports Comic Lettering as SVG and previews standalone effects.
- **Playground** edits motion, colors, and audio. Shared links include the configuration. Presets and favorites stay in the browser.
- **Documentation** covers npm installation, component props and usage examples.

Choose **Copy prompt** beside the power name to copy just the icon. The **Copy prompt** button beside **Copy code** copies the full component example, setup instructions, and a **Playground** link with the current settings.

## Install in a React project

React and React DOM 19 are peer dependencies. The npm package includes ES modules, TypeScript declarations and CSS. Your package manager installs the icon and font packages.

```sh
npm install @multiverse-ui/react
```

```tsx
'use client'

import { useState } from 'react'
import { PowerButton, PowerSwitch, PowerSlider, PowerComponent } from '@multiverse-ui/react'
import '@multiverse-ui/react/styles.css'

export function Panel() {
  const [on, setOn] = useState(false)
  const [volume, setVolume] = useState(40)
  return (
    <section>
      <PowerSwitch universe="anime" power="chakra" checked={on} onCheckedChange={setOn} />
      <PowerSlider universe="dc" power="speed-force" value={volume} onValueChange={setVolume} />
      <PowerButton
        universe="marvel"
        power="arc-reactor"
        disabled={!on}
        intensity={0.8}
        particles={40}
        sound={false}
        onClick={() => setVolume(100)}
      >
        Activate
      </PowerButton>
      <PowerComponent
        id="checkbox"
        power="web-slinger"
        componentProps={{ label: 'Remember me', onChange: (checked) => console.log(checked) }}
      />
    </section>
  )
}
```

Use `componentProps` for the selected control's content, values and callbacks. TypeScript infers these from its literal `id`. The gallery uses interactive defaults for indicators. Pass `componentProps={{value: 72}}` to drive a progress bar with your data. File controls read local files. Pass your own upload handler to send them to a service. The gallery has no account, server storage or upload endpoint.

To attach effects to your own control, place it inside `<PowerSurface options={{power: "mystic-portal"}}>`. For lettering use `<ComicWord word="boom" size={280} speed={1.2} />`. The exports `components`, `themes`, `collections` and `words` list available identifiers.

## Objects you can grab

Nine controls are objects with their own physics. Each one is still a form control with a value, a callback and keyboard support. With reduced motion they skip straight to the result.

| `id`              | What it does                                                             | Main props                              |
| ----------------- | ------------------------------------------------------------------------ | --------------------------------------- |
| `web-sling`       | A slider. Drag it, click the line to swing there, or pull it down to aim | `value`, `min`, `max`, `onChange`       |
| `stone-gauntlet`  | Picks up to six things. One button adds the rest, then snaps             | `stones`, `value`, `onChange`, `onSnap` |
| `storm-hammer`    | Slam to confirm. It charges while you hold it high                       | `label`, `doneLabel`, `onConfirm`       |
| `signal-light`    | A switch with a beam you can aim                                         | `checked`, `emblem`, `onCheckedChange`  |
| `vault-dial`      | A combination lock with a heavy dial                                     | `code`, `showCode`, `onUnlock`          |
| `power-ring`      | Holds a few uses. Charge it at the lantern, spend them on the sky        | `uses`, `value`, `onChange`, `onUse`    |
| `katana-slide`    | Slide to confirm. It cuts the label in two                               | `label`, `doneLabel`, `onConfirm`       |
| `capsule-machine` | Picks one prize at random                                                | `prizes`, `onPrize`                     |
| `scouter`         | A password field that reads how strong it is                             | `value`, `onChange`, `onStrength`       |

```tsx
<PowerComponent
  id="katana-slide"
  universe="anime"
  power="demon-slayer"
  componentProps={{ label: 'Pull to delete', doneLabel: 'Deleted', onConfirm: remove }}
/>
```

`vault-dial` checks its code in the browser, so use it for fun and not to protect anything. `scouter` makes a rough guess, so check passwords on your server too. Inside a `PowerScene`, a snap, a slam and a sword cut hit the whole scene. The idea of controls as physical objects comes from [Pin UI](https://www.pinui.xyz/). The code and drawings here are our own.

## Let powers hit the page

Each power has a second, bigger version that works on the real elements around it. We call it an act. Bleach cuts the page in two. Ocean King floods it. Cosmic Infinity turns half of it to dust, then rewinds. When an act ends, every element is back in its place with its value intact.

```tsx
import { PowerScene } from '@multiverse-ui/react'

export function Checkout() {
  return (
    <PowerScene power="bleach" trigger="tap">
      <h2>Your order</h2>
      <p>Canvas tote, $38</p>
      <button type="button">Pay</button>
    </PowerScene>
  )
}
```

`trigger="tap"` runs the act on every click. The default, `trigger="hold"`, runs it when someone holds a button down for 620 ms or clicks a library button five times in a row. A single click only nudges the neighbours.

A new click or key press ends the act immediately, so nobody has to wait for one. Acts don't run with reduced motion, at intensity 0 or in a hidden tab.

An act moves up to 28 visible elements. It looks for headings, paragraphs, fields and buttons. To choose them yourself, add `data-mv-piece` to the elements that should move. The act then leaves everything else alone.

Without React, call `unleash`. The optional third argument is the point of impact in viewport coordinates.

```js
import { unleash } from '@multiverse-ui/react/effects'

const form = document.querySelector('form')
form.addEventListener('submit', (event) => {
  event.preventDefault()
  unleash(form, { power: 'cosmic-infinity' })
})
```

## What moves when you click

A stand-alone button plays its power's own move and can leave its place for a moment. Click the empty spot and the button still gets the click. Toggles lean. Sliders, tabs, ratings, menus and anything else with several parts stay put, so the next thing to click is where you left it. Clicking into a text field only places the cursor.

Some moves leave afterimages. Those are copies marked `data-mv-ghost`, `inert` and `aria-hidden`, and the library removes them when the move ends. If your tests find elements by text or class, exclude `[data-mv-ghost]`.

## Use Canvas without React

Import this entry from a browser bundle after mounting the button. It has no React runtime imports.

```js
import { emit } from '@multiverse-ui/react/effects'

document.querySelector('button').addEventListener('click', (event) => {
  const rect = event.currentTarget.getBoundingClientRect()
  emit(
    {
      x: event.detail ? event.clientX : rect.x + rect.width / 2,
      y: event.detail ? event.clientY : rect.y + rect.height / 2,
      target: event.currentTarget,
      phase: 'release',
    },
    { power: 'thunder-god', chaos: 'chakra', particles: 30 },
  )
})
```

To draw a burst on your own canvas, for a preview or a poster image, load it with `loadBurst`. You keep the clock. `draw` paints the burst as it looks that many milliseconds after the hit, centred on the canvas origin.

```js
import { loadBurst } from '@multiverse-ui/react/effects'

const context = document.querySelector('canvas').getContext('2d')
const burst = await loadBurst({ power: 'star-shield' })
context.translate(150, 100)
burst.draw(context, burst.duration * 0.3)
```

## Configure motion and themes

The power ID determines the universe. With only a universe, the first collection supplies the defaults. Use `resolve({power: "ocean-king"})` to inspect a complete configuration. The documentation page lists the props and provides a live example for every control.

| Setting                      | Meaning                                                                       |
| ---------------------------- | ----------------------------------------------------------------------------- |
| primary, secondary           | Six-digit hex colors                                                          |
| size, rounding               | Control scale and preferred corner radius in CSS pixels                       |
| particles, intensity         | Particle budget and effect multiplier. Use intensity 0 to turn off effects    |
| duration, stiffness, damping | Milliseconds, spring stiffness and damping                                    |
| glow, radius, trail, shake   | Glow multiplier, burst radius in pixels, trail density and shake displacement |
| gravity                      | Vertical acceleration in pixels per second squared                            |
| sound, volume                | Audio opt-in and gain between 0 and 1                                         |
| reducedFlash, chaos          | Lower flash contrast and optional second power                                |
| lettering                    | Draw a sound word with each burst. On by default                              |

Override `--mv-ink`, `--mv-paper`, `--mv-display` and `--mv-face` on `.mv-root` for local typography and surfaces. Use props for the two effect colors. Components support keyboard focus and honor reduced motion. Provide descriptive labels and test the contrast of custom palettes. The gallery targets current browsers with the HTML popover and dialog APIs. Floating panels switch sides at viewport edges. WebGL is optional for the universe transition.

## Contribute

[Report a bug](https://github.com/Dhirenderchoudhary/Multiverse-UI/issues) with the browser, component, power, and steps to reproduce it. For a pull request, describe the behavior you changed and include a test. A short recording helps reviewers check motion changes.

The gallery imports the workspace source and generates the props reference during development and builds. Run `pnpm release` to create `artifacts/multiverse-ui-react.tgz` locally without publishing it.

| Path                                                   | What to edit                                                   |
| ------------------------------------------------------ | -------------------------------------------------------------- |
| [apps/web/app](apps/web/app)                           | Gallery, effects, playground, and documentation                |
| [packages/ui/src/controls](packages/ui/src/controls)   | Interactive controls, shared hooks, and the component registry |
| [packages/ui/src/render](packages/ui/src/render)       | Drawing functions for each universe and shared drawing tools   |
| [packages/ui/src/lettering](packages/ui/src/lettering) | Glyphs, words, SVG generation, and animation styles            |
| [tests/unit](tests/unit)                               | Physics, rendering, theme, and lettering tests                 |
| [tests/e2e](tests/e2e)                                 | Browser interaction and accessibility checks                   |

To add a control, implement its optional props and register it in [the catalog](packages/ui/src/controls/registry.ts). Add a browser test that exercises the new behavior. The gallery, playground, and generated docs use the same entry.

To add a power, declare its ID in [types.ts](packages/ui/src/types.ts) and configure it in [themes.ts](packages/ui/src/themes.ts). Add its drawing code to the universe renderer. Check particle behavior, audio, the control response in [shared.ts](packages/ui/src/controls/shared.ts), and its gallery icon.

### Verify a change

[CI](.github/workflows/ci.yml) runs one job on every pull request and push to `main`. Run the same checks locally with these commands.

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
pnpm test:package
```

The package test installs the archive in an empty project, compiles the examples, and renders every component.

For UI changes, run the full browser suite locally after the build.

```sh
pnpm exec playwright install chromium webkit firefox
pnpm e2e
```

Playwright starts the production site on port 3128. Set `PORT` to use another free port. Chromium runs the full suite. WebKit and Firefox run smoke tests. Screenshots go to `artifacts/`.

## Deploy

For Vercel, set the project root to `apps/web` and allow access to files outside the root. [vercel.json](apps/web/vercel.json) supplies the install and build commands. If you deploy a fork, set `NEXT_PUBLIC_REPOSITORY_URL` to point the source menu to your repository.

To serve a local production build, run `pnpm build` followed by `pnpm --filter web start`.

## License

Multiverse UI is available under the [MIT license](LICENSE). Fonts, icons, and other dependencies retain their own licenses. The project is independent of the owners of the named universes and shows.
