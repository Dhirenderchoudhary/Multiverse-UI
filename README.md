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
  <a href="https://multiverse-ui.dhirenderchoudhary.com/docs">Docs</a>
</p>

[![Web Sling, Stone Gauntlet, and Storm Hammer in the Multiverse UI gallery](docs/gallery.png)](https://multiverse-ui.dhirenderchoudhary.com/)

I built Multiverse UI to bring comic book physics to React. Try **Web Sling** in the [gallery](https://multiverse-ui.dhirenderchoudhary.com/). Pull the slider down, aim, and let go. The arrow keys work too.

## Add a button to your app

Install [`@multiverse-ui/react`](https://www.npmjs.com/package/@multiverse-ui/react) in a project with React 19 and React DOM 19.

```sh
npm install @multiverse-ui/react
```

Import the stylesheet once in your app.

```tsx
'use client'

import { PowerButton } from '@multiverse-ui/react'
import '@multiverse-ui/react/styles.css'

export default function LightningButton() {
  return <PowerButton power="thunder-god">Call lightning</PowerButton>
}
```

Click the button to see the lightning. For a portal, try `power="mystic-portal"`. You can adjust the motion and colors in the [playground](https://multiverse-ui.dhirenderchoudhary.com/playground), then select **Copy code**.

## Run the gallery locally

Run the gallery from source to try Web Sling and page-wide effects. The npm release (`1.0.0`) doesn't include them.

With Node.js 22.18 or later, run these commands from the repository root.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Before opening a pull request, run `pnpm test` and check the [CI workflow](.github/workflows/ci.yml).

By [Dhirender Choudhary](https://github.com/Dhirenderchoudhary) · [MIT license](LICENSE)
