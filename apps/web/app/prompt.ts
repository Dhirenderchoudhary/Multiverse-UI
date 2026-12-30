import {
  resolve,
  themes,
  type EffectOptions,
  type Power,
  type Settings,
  type Word,
} from '@multiverse-ui/react'
import { playgroundUrl } from './playground/config'
import type { Entry } from './state'

type Subject =
  | { kind: 'component'; entry: Entry; options: EffectOptions; background?: string }
  | { kind: 'lettering'; word: Word; color?: string; size: number; speed: number; effects: EffectOptions }
  | { kind: 'effect'; options: Settings; svg: string }
  | { kind: 'icon'; name: string; power: Power; size: number; strokeWidth: number; color: string }

const install = 'Install the library with `npm install @multiverse-ui/react` or the project’s equivalent.'
const react = install + ' Use React 19 and React DOM 19. Import the stylesheet in the example once per app.'

function playback({ power, chaos, intensity, sound, volume }: EffectOptions) {
  const layer = power && chaos && chaos !== power ? ` with ${themes[chaos].name} layered on top` : ''
  const visual =
    intensity === 0
      ? 'Intensity is zero. Check that no burst plays.'
      : `Check the burst${layer}, then enable reduced motion and confirm the burst stops.`
  const audio =
    sound && volume ? `Check sound at volume ${volume} after a user gesture.` : 'Keep the interaction silent.'
  return visual + ' ' + audio
}

export function agentPrompt(code: string, subject: Subject) {
  const example = `\`\`\`${subject.kind === 'effect' ? 'js' : 'tsx'}\n${code}\n\`\`\``
  const verify = 'Run the project type check or build. Open the page and check for console errors.'
  switch (subject.kind) {
    case 'component': {
      const { entry, background = '#ffffff' } = subject
      const options = resolve(subject.options)
      const url = playgroundUrl({ component: entry.id, background, options })
      return [
        `Add the Multiverse UI ${entry.name} with the ${themes[options.power].name} power to this project. Match this Playground preview exactly.\n${url}`,
        react,
        'Use this working example. Keep its settings and connect it to the app’s data and handlers.' +
          (code.includes('<PowerComponent') ? ' Pass control-specific props through `componentProps`.' : ''),
        example,
        `Verify the interaction described in the gallery. “${entry.hint}” Try a pointer and the keyboard where supported. Compare the result with the preview at desktop and mobile widths.`,
        playback(options),
        verify,
      ].join('\n\n')
    }
    case 'lettering': {
      const { word, color = word.color, size, speed, effects } = subject
      return [
        `Add the animated Multiverse UI comic lettering "${word.text}" to this project. Keep its ${word.back} backdrop and ${word.motion} animation.`,
        react,
        example,
        `Check that "${word.text}" renders in ${color} at ${size}px wide. Click it and press Enter to verify that it replays at ${speed}x speed.`,
        playback(effects),
        verify,
      ].join('\n\n')
    }
    case 'effect': {
      const { options, svg } = subject
      const name = themes[options.power].name
      return [
        `Add the standalone Multiverse UI ${name} effect to this project. ${install}`,
        'Mount this accessible button before the bundled JavaScript runs. Bind the listener once.',
        `\`\`\`html\n<button type="button" data-effect="${options.power}" aria-label="Play ${name}">\n  ${svg}\n</button>\n\`\`\``,
        example,
        options.intensity === 0
          ? 'Test the button with a click and Enter.'
          : 'Click two spots to check that the burst starts at the pointer. Press Enter to check that it starts at the center.',
        playback(options),
        verify,
      ].join('\n\n')
    }
    case 'icon': {
      const { name, power, size, strokeWidth, color } = subject
      return [
        `Add the ${themes[power].name} power icon to this React project. Install the icons with \`npm install lucide-react\` or the project’s equivalent. Keep a visible label next to the decorative icon.`,
        example,
        `Confirm that ${name} renders at ${size} by ${size} pixels in ${color} with a stroke width of ${strokeWidth}. ${verify}`,
      ].join('\n\n')
    }
  }
}
