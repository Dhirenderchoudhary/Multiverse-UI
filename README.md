# Multiverse UI

[Gallery](https://multiverse-ui.dhirenderchoudhary.com/) · [Playground](https://multiverse-ui.dhirenderchoudhary.com/playground) · [Effects](https://multiverse-ui.dhirenderchoudhary.com/effects) · [Docs](https://multiverse-ui.dhirenderchoudhary.com/docs) · [npm](https://www.npmjs.com/package/@multiverse-ui/react)

I built Multiverse UI to bring comic book physics to React buttons, sliders, and switches.

[![Multiverse UI. Every interaction has a superpower.](apps/web/public/multiverse-ui.jpg)](https://multiverse-ui.dhirenderchoudhary.com/)

In the [gallery](https://multiverse-ui.dhirenderchoudhary.com/), select **DC**. Type anything in **Discount code**, then click **Absolute Zero**. The checkout freezes and shatters. Your code stays put.

## Add a button to your app

Install the package in a project with React 19 and React DOM 19.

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
