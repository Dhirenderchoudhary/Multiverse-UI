# Multiverse UI

Every interaction has a superpower.

[Dhirender Choudhary](https://github.com/Dhirenderchoudhary) · [MIT license](LICENSE)

Multiverse UI pairs React controls with procedural motion, Canvas effects, and animated SVG lettering. Explore 68 controls, 29 power collections, and 58 animated words in the gallery. Use the standalone effects entry in a browser bundle without React.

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
- **Documentation** lists the props for each control and provides the React package download.

## Install in a React project

Download the archive from **Documentation** or copy `apps/web/public/multiverse-ui-react.tgz` beside your package manifest. React and React DOM 19 are peer dependencies. pnpm installs the icon and font packages. The package ships ESM, declarations, source and CSS.

```sh
pnpm add ./multiverse-ui-react.tgz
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

Override `--mv-ink`, `--mv-paper`, `--mv-display` and `--mv-face` on `.mv-root` for local typography and surfaces. Use props for the two effect colors. Components support keyboard focus and honor reduced motion. Provide descriptive labels and test the contrast of custom palettes. The gallery targets current browsers with the HTML popover and dialog APIs. Floating panels switch sides at viewport edges. WebGL is optional for the universe transition.

## Contribute

[Report a bug](https://github.com/Dhirenderchoudhary/Multiverse-UI/issues) with the browser, component, power, and steps to reproduce it. For a pull request, describe the behavior you changed and include a test. A short recording helps reviewers check motion changes.

The gallery imports the workspace source for live updates. The download is a snapshot. Run `pnpm release` after editing the library to rebuild the archive and the props reference. This command only writes local files.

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

```sh
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
pnpm test:package
pnpm exec playwright install chromium webkit firefox
pnpm e2e
```

The package check installs the tarball in an empty project, compiles the generated examples, and renders every control and word. Playwright starts the production build on port 3128. Set `PORT` to select another free port. Chromium runs the full suite. Mobile WebKit and desktop Firefox run smoke tests. Screenshots go to the ignored `artifacts/` directory.

## Continuous integration and delivery

[CI](.github/workflows/ci.yml) runs on pull requests and pushes to `main`. It checks formatting, types, unit tests, and the installed package. Chromium, Firefox, and WebKit test the same production build in parallel. Failed browser jobs save traces for seven days.

After all three browsers pass on `main`, open the [CI run](https://github.com/Dhirenderchoudhary/Multiverse-UI/actions/workflows/ci.yml) and download `multiverse-ui-<commit>`. The archive contains the source ZIP, the tested React package, and `SHA256SUMS`. Extract it and run `shasum -a 256 -c SHA256SUMS` to verify both files. GitHub retains the bundle for 30 days.

## Deploy the gallery

For Vercel, set the project root to `apps/web` and allow access to files outside the root. [vercel.json](apps/web/vercel.json) supplies the install and build commands. If you deploy a fork, set `NEXT_PUBLIC_REPOSITORY_URL` to point the source menu to your repository.

1. Create GitHub environments named `preview` and `production`. Restrict deployments to `main`. Add a reviewer for production if your GitHub plan supports it.
2. In each environment, configure `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, and `VERCEL_TOKEN` as secrets for the intended Vercel project. Keep the token out of the repository.
3. Open [Deploy gallery](.github/workflows/deploy.yml) in GitHub Actions. Run it on `main` with `preview` selected. Check the deployment URL before running it with `production`.

The manual workflow reruns CI on the selected commit. Only the deployment job receives Vercel credentials. If Vercel also deploys Git pushes, disable that integration to keep deployments manual.

To serve a local production build, run `pnpm build` followed by `pnpm --filter web start`.

## License

Multiverse UI is available under the [MIT license](LICENSE). Fonts, icons, and other dependencies retain their own licenses. The project is independent of the owners of the named universes and shows.
