# Multiverse UI for React

I built Multiverse UI to bring comic book physics to React. Pull a web to set a slider, swing a hammer to confirm an action, or snap six stones to scatter the page.

[Gallery](https://multiverse-ui.dhirenderchoudhary.com/) · [Playground](https://multiverse-ui.dhirenderchoudhary.com/playground) · [Effects](https://multiverse-ui.dhirenderchoudhary.com/effects) · [Docs](https://multiverse-ui.dhirenderchoudhary.com/docs)

[![Multiverse UI — Every interaction has a superpower.](https://multiverse-ui.dhirenderchoudhary.com/multiverse-ui.jpg)](https://multiverse-ui.dhirenderchoudhary.com/)

The library includes 77 React components, 41 powers, and 58 animated SVG words. [Try the Stone Gauntlet](https://multiverse-ui.dhirenderchoudhary.com/playground?component=stone-gauntlet&power=cosmic-infinity) to adjust the motion and copy the code.

## Install

Use React 19 and React DOM 19. The package includes TypeScript declarations.

```sh
npm install @multiverse-ui/react
```

## Try the Stone Gauntlet

Import the stylesheet once. Choose **Add all**, then **Snap**. The effect reaches the other elements inside `PowerScene`.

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

Pass `componentProps={{ onSnap: handleSnap }}` to `PowerComponent` to receive the selected stone IDs. For a standalone control, omit `PowerScene`.

## Pick an effect

- Use `PowerButton`, `PowerSwitch`, or `PowerSlider` directly. Set `power` to change the effect.
- Wrap your own controls in `PowerSurface` or render animated lettering with `<ComicWord word="boom" />`.
- Without React, import `emit`, `unleash`, or `loadBurst` from `@multiverse-ui/react/effects` in a browser bundle.

Sound is off by default. Set `intensity={0}` to disable effects.

By [Dhirender Choudhary](https://github.com/Dhirenderchoudhary) · [MIT license](https://github.com/Dhirenderchoudhary/Multiverse-UI/blob/main/LICENSE)
