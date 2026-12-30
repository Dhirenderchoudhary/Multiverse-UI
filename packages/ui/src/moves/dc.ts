import type { Move, Pose } from './engine'

/** Heavy things stop, they do not bounce. */
const firm = { ms: 160, hz: 3, decay: 14 }

export const dc: Record<string, Move> = {
  // Gone into the dark. Then it drops from above, without a wobble.
  'dark-vigilante': () => ({
    hit: 230,
    poses: [
      { at: 55, sy: 0.88, y: 5, filter: 'brightness(.3)', ease: 'out' },
      { at: 105, y: -60, sx: 0.8, sy: 1.2, opacity: 0, filter: 'brightness(0)', ease: 'cut' },
      { at: 160, y: -84, sx: 0.84, sy: 1.3, opacity: 1, filter: 'brightness(0)', ease: 'in' },
      { at: 230, y: 11, sx: 1.2, sy: 0.68, filter: 'brightness(.45)', ease: 'cut' },
      { at: 310, y: 11, sx: 1.2, sy: 0.68, filter: 'brightness(.7)', ease: 'io' },
      { at: 520, y: 0, sx: 1.02, sy: 0.98 },
    ],
    settle: firm,
  }),
  // Off one side of the card and back in from the other before the eye has caught up.
  'speed-force': ({ w }) => ({
    hit: 205,
    poses: [
      { at: 45, x: -16, sx: 0.88, sy: 1.08, lean: 16, ease: 'in' },
      { at: 110, x: w * 1.25, sx: 1.7, sy: 0.66, lean: -26, opacity: 0.9, ease: 'cut' },
      { at: 122, x: -w * 1.25, sx: 1.7, sy: 0.66, lean: -26, opacity: 0, ease: 'cut' },
      { at: 134, x: -w * 1.25, sx: 1.7, sy: 0.66, lean: -26, opacity: 1, ease: 'linear' },
      { at: 205, x: 22, sx: 1.3, sy: 0.82, lean: -18, ease: 'out' },
      { at: 285, x: -5, sx: 0.94, sy: 1.05, lean: 9 },
    ],
    settle: { ms: 190, hz: 9, decay: 13 },
    echo: { count: 4, gap: 24, filter: 'saturate(2) brightness(1.5)' },
  }),
  // Folds into a line of light, then is drawn again from nothing.
  'emerald-constructs': () => ({
    hit: 235,
    poses: [
      { at: 75, sx: 1.22, sy: 0.04, filter: 'brightness(3)', ease: 'in' },
      { at: 125, sx: 0.03, sy: 0.04, y: -8, filter: 'brightness(4)', ease: 'out' },
      { at: 180, sx: 1.18, sy: 0.05, y: -8, filter: 'brightness(4)', ease: 'out' },
      { at: 235, sx: 1.06, sy: 1.16, y: -8, filter: 'brightness(2.2)', ease: 'linear' },
      { at: 430, sx: 1.02, sy: 1.02, y: -5, filter: 'brightness(1.35)', ease: 'io' },
      { at: 640, y: 0 },
    ],
    settle: firm,
  }),
  // Lifts off with one fist forward, hangs there, and lands like a building.
  'solar-strength': () => ({
    hit: 250,
    poses: [
      { at: 50, y: 7, sx: 1.08, sy: 0.84, ease: 'out' },
      { at: 165, y: -62, x: 10, r: -9, sx: 0.97, sy: 1.06, filter: 'brightness(1.25)', ease: 'io' },
      { at: 200, y: -66, x: 10, r: -9, filter: 'brightness(1.4)', ease: 'in' },
      { at: 250, y: 13, sx: 1.26, sy: 0.66, filter: 'brightness(1.6)', ease: 'cut' },
      { at: 330, y: 13, sx: 1.26, sy: 0.66, filter: 'brightness(1.3)', ease: 'io' },
      { at: 540, y: -7, sx: 0.98, sy: 1.04, ease: 'io' },
      { at: 800, y: 1 },
    ],
    settle: firm,
  }),
  // One full turn that knocks the blow aside, then a step to each side.
  'amazon-warrior': () => ({
    hit: 200,
    poses: [
      { at: 60, r: -26, x: -12, sx: 0.94, sy: 0.94, ease: 'in' },
      { at: 200, r: 360, x: 16, sx: 1.16, sy: 1.16, filter: 'brightness(1.7)', ease: 'cut' },
      { at: 201, r: 0, x: 16, sx: 1.16, sy: 1.16, filter: 'brightness(1.7)', ease: 'out' },
      { at: 300, x: 30, r: 11, lean: -8, ease: 'io' },
      { at: 460, x: -20, r: -7, lean: 5, ease: 'io' },
      { at: 620, x: 6, r: 2 },
    ],
    settle: { ms: 260, hz: 3, decay: 9 },
  }),
  // A swell gets under it, tips it one way, then the other, and sets it down.
  'ocean-king': () => ({
    hit: 170,
    poses: [
      { at: 90, y: 12, r: 4, sy: 0.92, ease: 'io' },
      { at: 290, y: -20, x: -20, r: -13, ease: 'io' },
      { at: 520, y: -8, x: 22, r: 11, ease: 'io' },
      { at: 760, y: 13, x: -12, r: -7, ease: 'io' },
      { at: 970, y: -6, x: 4, r: 4, ease: 'io' },
      { at: 1130, y: 3, r: -2 },
    ],
    settle: { ms: 420, hz: 1.8, decay: 5 },
  }),
  // Dealt like a card, turned over twice, and it lands grinning.
  'chaos-carnival': () => ({
    hit: 240,
    poses: [
      { at: 45, flip: -28, r: 6, y: 5, ease: 'io' },
      { at: 145, flip: 190, r: -15, y: -46, ease: 'linear' },
      { at: 240, flip: 360, r: 4, y: 4, sx: 1.14, sy: 0.88, ease: 'cut' },
      { at: 241, flip: 0.01, r: 4, y: 4, sx: 1.14, sy: 0.88, ease: 'io' },
      { at: 390, flip: 180, r: 13, y: 8, ease: 'io' },
      { at: 540, flip: 360, r: -9, y: 3, ease: 'cut' },
      { at: 541, flip: 0.01, r: -9, y: 3 },
    ],
    settle: { ms: 460, hz: 3.4, decay: 6 },
  }),
  // Pressed flat, held there shaking, and allowed up when he says so.
  'cosmic-tyrant': ({ h }) => ({
    hit: 125,
    poses: [
      { at: 60, y: -16, sx: 0.95, sy: 1.12, filter: 'brightness(1.3)', ease: 'in' },
      { at: 125, y: h * 0.34, sx: 1.36, sy: 0.26, filter: 'brightness(.6)', ease: 'linear' },
      ...Array.from({ length: 8 }, (_, i): Pose => ({
        at: 175 + i * 46,
        x: i % 2 ? 3 : -3,
        y: h * 0.34,
        sx: 1.36 - i * 0.012,
        sy: 0.24 + i * 0.022,
        filter: 'brightness(.6)',
        ease: 'linear',
      })),
      { at: 620, y: h * 0.2, sx: 1.18, sy: 0.6, filter: 'brightness(.75)', ease: 'io' },
      { at: 860, sx: 1.01, sy: 0.99 },
    ],
    settle: firm,
  }),
}
