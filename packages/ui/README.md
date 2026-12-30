# Multiverse UI for React

By [Dhirender Choudhary](https://github.com/Dhirenderchoudhary)

Install the package in a project with React 19 and React DOM 19.

```sh
npm install @multiverse-ui/react
```

Import the CSS once in your app. The package includes ES modules, styles and TypeScript declarations.

```tsx
'use client'
import { useState } from 'react'
import { PowerButton, PowerSwitch, PowerSlider } from '@multiverse-ui/react'
import '@multiverse-ui/react/styles.css'

export function Controls() {
  const [on, setOn] = useState(true)
  const [level, setLevel] = useState(40)
  return (
    <div style={{ display: 'grid', gap: 48 }}>
      <PowerButton power="arc-reactor" disabled={!on} onClick={() => setLevel(100)}>
        Activate
      </PowerButton>
      <PowerSwitch power="chakra" checked={on} onCheckedChange={setOn} />
      <PowerSlider power="speed-force" value={level} onValueChange={setLevel} />
    </div>
  )
}
```

Import `PowerComponent` for the whole registry. Use `id` to pick a control, pass its props in `componentProps` and set `power` or `universe` on the wrapper. Read `components`, `collections`, `themes` and `words` for the available choices. Use `PowerSurface` to attach effects to custom children. Render animated lettering with `<ComicWord word="boom" />`. Use `wordSvg` for standalone SVG output.

Wrap plain HTML or library controls in `<PowerScene power="bleach" trigger="tap">` and the power cuts, floods or throws the real elements inside, then puts them back. Without React, call `unleash(element, { power: "bleach" })` from `@multiverse-ui/react/effects`. Add `data-mv-piece` to choose which elements move.

The vanilla renderer is available as `emit` from `@multiverse-ui/react/effects`. Call it with viewport coordinates and an options object. Use `loadBurst` from the same entry to draw a burst on your own canvas.

Sound requires a user gesture and explicit opt-in. Set intensity to zero to disable motion effects. Use descriptive labels for keyboard and screen reader users. Test contrast when changing colors.
