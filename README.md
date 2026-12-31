<h1 align="center">
  <a href="https://multiverse-ui.dhirenderchoudhary.com/">
    <img src="docs/multiverse-ui.svg" alt="Multiverse UI" width="360">
  </a>
</h1>

<p align="center"><strong>Every interaction has a superpower.</strong></p>

<p align="center">
  <a href="https://multiverse-ui.dhirenderchoudhary.com/">Gallery</a> ·
  <a href="https://multiverse-ui.dhirenderchoudhary.com/playground">Playground</a> ·
  <a href="https://multiverse-ui.dhirenderchoudhary.com/effects">Effects</a> ·
  <a href="https://multiverse-ui.dhirenderchoudhary.com/docs">Docs</a> ·
  <a href="https://www.npmjs.com/package/@multiverse-ui/react">npm</a>
</p>

[![Web Sling, Stone Gauntlet, and Storm Hammer in the Multiverse UI gallery](docs/gallery.png)](https://multiverse-ui.dhirenderchoudhary.com/)

I built Multiverse UI to bring comic book physics to React. In the [gallery](https://multiverse-ui.dhirenderchoudhary.com/), drag a stone into the gauntlet. Select **Add all** to fill the remaining slots, then **Snap**.

Choose from 77 React components, 41 powers, and 58 animated SVG words. Switch between Marvel, DC, and Anime without losing your place in the gallery.

## Add the Stone Gauntlet

Install [`@multiverse-ui/react`](https://www.npmjs.com/package/@multiverse-ui/react) in a project with React 19 and React DOM 19.

```sh
npm install @multiverse-ui/react
```

Import the stylesheet once. Wrap the controls in `PowerScene` so the snap reaches the heading too.

```tsx
'use client'

import { PowerComponent, PowerScene } from '@multiverse-ui/react'
import '@multiverse-ui/react/styles.css'

export default function Gauntlet() {
  return (
    <PowerScene>
      <h2>Collect all six stones</h2>
      <PowerComponent id="stone-gauntlet" power="cosmic-infinity" />
    </PowerScene>
  )
}
```

Try the [Stone Gauntlet in the playground](https://multiverse-ui.dhirenderchoudhary.com/playground?component=stone-gauntlet&power=cosmic-infinity). Adjust the motion and colors, then select **Copy code** or **Copy prompt**.

## Run the gallery locally

With Node.js 22.18 or later, run these commands from the repository root.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). [CONTRIBUTING.md](CONTRIBUTING.md) lists the checks to run before a pull request, and the steps to add a power or a control.

By [Dhirender Choudhary](https://github.com/Dhirenderchoudhary) · [MIT license](LICENSE)
