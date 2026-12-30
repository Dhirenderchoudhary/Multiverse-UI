# Contributing

The library is in `packages/ui/src`. The site is in `apps/web`, and it reads the library from source, so your edits show up in `pnpm dev` without a build. The exception is `@multiverse-ui/react/effects`, which comes from the build.

## Checks

CI runs these on every pull request.

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
pnpm test:package
```

CI doesn't run the browser tests, so run them yourself. They open the built site, so build it first.

```sh
pnpm exec playwright install
pnpm build
pnpm e2e
```

## Add a power

Start with the settings. `pnpm typecheck` then fails until the power has a burst, a move, an act and an icon.

1. Add a `power('your-power', { … })` entry to `packages/ui/src/powers/marvel.ts`, `dc.ts` or `anime.ts`. It holds the name, colors, spring, particle, sound, impact and sound effect word. `powers/spec.ts` describes each field. The first entry in a file is the default power for that universe, so add yours further down. No two powers may share the same stiffness and damping.
2. Draw its burst in `packages/ui/src/render/<universe>.ts`. This is what a click paints around a control.
3. Add its move to `packages/ui/src/moves/<universe>.ts`. This is how the control itself moves when hit. The blow has to land within 260 ms.
4. Write its act in `packages/ui/src/acts/<universe>/your-power.ts` and list it in the `index.ts` beside it. This is what `unleash` does to a whole page. `span`, `inside` and `smooth` in `acts/stage.ts` handle the timing.
5. Pick an icon in `apps/web/app/icons.ts`.

Two more are optional. `packages/ui/src/motifs.tsx` draws the lines behind a control, and a power that isn't listed there gets the orbit rings. If the main color is nearly black, add the power to `inky` in `apps/web/app/Gallery.tsx` so its panel lights up in the second color.

Update the number of powers in the README, then try the power in the gallery, on the effects page and with your system's reduced motion setting on.

## Add a control

1. Write the component in the file for its kind in `packages/ui/src/controls`, or in `packages/ui/src/gear` if it's a drawn object. Give every prop a default, because the gallery renders each control without any.
2. Style it in the matching CSS file. `inputs.tsx`, `pickers.tsx` and `sliders.tsx` have files of the same name in `controls/forms`. Toasts, dialogs, counters and navigation are in `controls/feedback`. Everything else is in `controls/styles.css` or `gear/gear.css`.
3. Register it in `packages/ui/src/controls/registry.ts`. The gallery, playground and docs read that list.
4. Add a browser test in `tests/e2e`, and update the number of controls in the README and in the tests that count them.

## CSS order

`forms.css` and `feedback.css` only import the files in their folders. Keep the imports in order, because `powers.css`, `universes.css` and `motion.css` override the files before them.
