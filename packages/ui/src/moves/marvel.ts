import type { Move, Pose } from './engine'
import type { PowerOf } from '../powers'

export const marvel: Record<PowerOf<'marvel'>, Move> = {
  // Charges until it is nearly white, fires to the right, and is shoved left by its own shot.
  'arc-reactor': () => ({
    hit: 190,
    poses: [
      { at: 90, sx: 0.84, sy: 0.84, filter: 'brightness(1.35) saturate(1.3)', ease: 'io' },
      { at: 180, x: 12, sx: 0.74, sy: 0.8, filter: 'brightness(2) saturate(.8)', ease: 'cut' },
      { at: 190, x: -30, sx: 0.78, sy: 1.2, lean: 12, filter: 'brightness(1.7)', ease: 'out' },
      { at: 300, x: -58, sx: 0.96, sy: 1.04, r: -5, lean: 8, filter: 'brightness(1.15)', ease: 'io' },
      { at: 450, x: 9, sx: 1.07, sy: 0.95, r: 1 },
    ],
    settle: { ms: 260, hz: 4, decay: 12 },
  }),
  // Struck from above, then it twitches while the current runs out of it.
  'thunder-god': ({ seed }) => ({
    hit: 100,
    poses: [
      { at: 50, y: -12, sx: 0.92, sy: 1.12, ease: 'in' },
      { at: 100, y: 18, sx: 1.34, sy: 0.5, filter: 'brightness(2.4) saturate(.6)', ease: 'cut' },
      { at: 160, y: 14, sx: 1.26, sy: 0.6, filter: 'brightness(1)', ease: 'cut' },
      ...Array.from({ length: 8 }, (_, i): Pose => {
        const k = 1 - i / 9,
          way = i % 2 ? 1 : -1
        return {
          at: 195 + i * 36,
          x: way * 13 * k,
          y: Math.sin(i * 2.4 + seed) * 7 * k,
          r: -way * 7 * k,
          sx: 1 + 0.12 * k * way,
          sy: 1 - 0.14 * k * way,
          filter: i % 3 ? 'brightness(1)' : 'brightness(2) saturate(.7)',
          ease: 'cut',
        }
      }),
      { at: 490, y: -6, sx: 0.97, sy: 1.05 },
    ],
    settle: { ms: 220, hz: 6, decay: 13 },
  }),
  // Yanked up on a line, swings from it, and lets go.
  'web-slinger': () => ({
    hit: 170,
    poses: [
      { at: 80, y: 10, sx: 1.12, sy: 0.76, ease: 'in' },
      { at: 170, y: -38, sx: 0.82, sy: 1.34, ease: 'out' },
      { at: 330, x: 50, y: -20, r: -19, ease: 'io' },
      { at: 580, x: -44, y: -16, r: 17, ease: 'io' },
      { at: 800, x: 26, y: -24, r: -10, ease: 'in' },
      { at: 920, x: 4, y: 11, sx: 1.2, sy: 0.7 },
    ],
    settle: { ms: 420, hz: 5, decay: 8 },
  }),
  // Swallowed by the portal behind it, spinning, then spat back out toward you.
  'mystic-portal': ({ w, h }) => {
    // A whole card only leans into the pull.
    const spin = w > 270 || h > 130 ? 0.14 : 1
    return {
      hit: 70,
      poses: [
        { at: 70, sx: 1.08, sy: 1.08, r: -8, ease: 'in' },
        { at: 270, sx: 0.04, sy: 0.04, r: 250 * spin, filter: 'brightness(.4) sepia(1)', ease: 'cut' },
        { at: 280, sx: 0.04, sy: 0.04, r: 250 * spin, opacity: 0, ease: 'cut' },
        {
          at: 420,
          sx: 0.04,
          sy: 0.04,
          r: -160 * spin,
          opacity: 1,
          filter: 'brightness(2.2) sepia(1)',
          ease: 'out',
        },
        { at: 580, y: -16, sx: 1.55, sy: 1.55, r: 7, filter: 'brightness(1.2)', ease: 'in' },
        { at: 690, y: 7, sx: 1.16, sy: 0.74 },
      ],
      settle: { ms: 420, hz: 5, decay: 9 },
    }
  },
  // Swells with rage, leaves the ground, and comes down like a fist.
  'gamma-rage': ({ h }) => ({
    hit: 235,
    poses: [
      { at: 60, sx: 1.1, sy: 0.76, y: h * 0.1, ease: 'out' },
      { at: 180, y: -50, sx: 1.32, sy: 1.42, r: -8, filter: 'saturate(1.7) brightness(1.15)', ease: 'in' },
      { at: 235, y: 16, sx: 1.5, sy: 0.42, filter: 'saturate(1.7) brightness(1.3)', ease: 'cut' },
      { at: 320, y: 16, sx: 1.5, sy: 0.42, ease: 'over' },
      { at: 420, y: -20, sx: 0.86, sy: 1.26, r: 5, ease: 'in' },
      { at: 520, y: 8, sx: 1.18, sy: 0.8 },
    ],
  }),
  // Takes the blow in and goes dead still. Then it all comes back out and rings.
  vibranium: () => ({
    hit: 245,
    poses: [
      { at: 60, sx: 0.8, sy: 0.8, filter: 'saturate(.1) brightness(.6)', ease: 'cut' },
      { at: 244, sx: 0.8, sy: 0.8, filter: 'saturate(.1) brightness(.6)', ease: 'cut' },
      { at: 245, sx: 1.42, sy: 1.42, filter: 'brightness(1.9)', ease: 'cut' },
      { at: 290, sx: 1.36, sy: 1.36, filter: 'brightness(1.4)', ease: 'linear' },
    ],
    settle: { ms: 640, hz: 7.5, decay: 5.5 },
  }),
  // Lifted by nothing at all. It drifts, changes its mind about its colour, and is dropped.
  'chaos-magic': () => ({
    hit: 150,
    poses: [
      { at: 150, y: -14, r: 6, sx: 0.94, sy: 1.06, filter: 'hue-rotate(0deg)', ease: 'io' },
      { at: 400, x: -22, y: -20, r: -17, lean: 9, filter: 'hue-rotate(-70deg) brightness(1.3)', ease: 'io' },
      { at: 660, x: 24, y: -28, r: 15, lean: -9, filter: 'hue-rotate(60deg) brightness(1.3)', ease: 'io' },
      { at: 850, x: 4, y: -36, r: -5, filter: 'hue-rotate(0deg)', ease: 'in' },
      { at: 950, y: 12, sx: 1.22, sy: 0.68 },
    ],
    echo: { count: 2, gap: 75, filter: 'hue-rotate(-40deg) saturate(1.6)' },
    settle: { ms: 380, hz: 5, decay: 9 },
  }),
  // Snapped out of existence to the right, then time runs backwards.
  'cosmic-infinity': () => ({
    hit: 120,
    poses: [
      { at: 70, sx: 0.84, sy: 1.08, ease: 'cut' },
      { at: 120, sx: 1.12, sy: 0.9, filter: 'brightness(2.2)', ease: 'in' },
      { at: 300, x: 84, y: -16, sx: 1.7, sy: 0.3, lean: -34, opacity: 0, filter: 'blur(5px)', ease: 'cut' },
      { at: 460, x: 84, y: -16, sx: 1.7, sy: 0.3, lean: -34, opacity: 0, filter: 'blur(5px)', ease: 'in' },
      {
        at: 630,
        x: -16,
        sx: 0.8,
        sy: 1.16,
        lean: 9,
        filter: 'brightness(1.8) hue-rotate(30deg)',
        ease: 'io',
      },
      { at: 720, x: 5, sx: 1.06, sy: 0.95 },
    ],
    settle: { ms: 240, hz: 4, decay: 12 },
  }),
  // Living tar. It hangs, lets go with a slap, and never quite stops wobbling.
  symbiote: () => ({
    hit: 220,
    poses: [
      { at: 180, y: 24, sx: 0.72, sy: 1.75, lean: 5, ease: 'in' },
      { at: 220, y: -12, sx: 1.5, sy: 0.46, lean: -10, ease: 'out' },
      { at: 350, y: 9, sx: 0.76, sy: 1.46, lean: 13, ease: 'io' },
      { at: 500, y: -3, sx: 1.3, sy: 0.74, lean: -10 },
    ],
    settle: { ms: 900, hz: 3.4, decay: 3.6 },
  }),
  // Thrown flat like a plate, off the far wall, and caught.
  'star-shield': ({ w }) => ({
    hit: 210,
    poses: [
      { at: 70, x: -22, r: -14, sx: 0.92, ease: 'in' },
      { at: 210, x: w * 0.55, y: -14, r: 8, sx: 1.2, sy: 0.62, filter: 'brightness(1.5)', ease: 'cut' },
      { at: 245, x: w * 0.55, y: -14, r: 8, sx: 0.7, sy: 1.2, ease: 'out' },
      { at: 400, x: -w * 0.42, y: 10, r: -9, sx: 1.16, sy: 0.72, ease: 'cut' },
      { at: 430, x: -w * 0.42, y: 10, r: -9, sx: 0.74, sy: 1.16, ease: 'out' },
      { at: 560, x: 10, sx: 1.1, sy: 0.86 },
    ],
    settle: { ms: 420, hz: 8, decay: 8 },
  }),
  // Two quick shoulders, one for each hand. It comes apart along the second cut.
  'adamantium-claws': () => ({
    hit: 120,
    poses: [
      { at: 60, x: -16, r: -10, sx: 0.88, sy: 1.08, ease: 'in' },
      { at: 120, x: 30, y: -10, r: 13, lean: -12, sx: 1.16, ease: 'out' },
      { at: 290, x: 24, y: -6, r: 9, ease: 'in' },
      { at: 340, x: -30, y: 8, r: -12, lean: 12, sx: 1.16, ease: 'out' },
      { at: 520, x: -8, r: -3 },
    ],
    cut: { from: 340, until: 640, angle: 32, slide: 18, gap: 11 },
    settle: { ms: 260, hz: 7, decay: 12 },
  }),
  // Down to the size of an ant, there and back, then far too big.
  'quantum-shrink': ({ w }) => ({
    hit: 60,
    poses: [
      { at: 60, sx: 1.12, sy: 1.12, ease: 'in' },
      { at: 200, sx: 0.12, sy: 0.12, ease: 'io' },
      { at: 380, x: w * 0.4, sx: 0.12, sy: 0.12, r: 12, ease: 'io' },
      { at: 600, x: -w * 0.4, sx: 0.12, sy: 0.12, r: -12, ease: 'io' },
      { at: 720, x: 0, sx: 0.12, sy: 0.12, filter: 'brightness(1.8)', ease: 'out' },
      { at: 860, y: -8, sx: 1.75, sy: 1.75, ease: 'io' },
      { at: 980, sx: 0.9, sy: 0.9 },
    ],
    settle: { ms: 380, hz: 5, decay: 8 },
  }),
  // Kicked over, revved, and it leaves rubber.
  'hellfire-rider': () => ({
    hit: 200,
    poses: [
      { at: 70, x: -14, y: 6, r: 6, sy: 0.88, ease: 'cut' },
      ...Array.from({ length: 5 }, (_, i): Pose => ({
        at: 90 + i * 22,
        x: -14 + (i % 2 ? 4 : -4),
        y: 6,
        r: 6 + (i % 2 ? 2 : -2),
        sx: 1.04,
        sy: 0.9,
        filter: 'brightness(1.3) saturate(1.5)',
        ease: 'cut',
      })),
      {
        at: 200,
        x: -10,
        y: -10,
        r: -20,
        sx: 1.08,
        sy: 1.04,
        filter: 'brightness(1.6) saturate(1.6)',
        ease: 'out',
      },
      { at: 420, x: 40, y: -26, r: -26, filter: 'brightness(1.3) saturate(1.5)', ease: 'in' },
      { at: 560, x: 10, y: 9, r: 5, sx: 1.2, sy: 0.74 },
    ],
    echo: { count: 3, gap: 34, filter: 'sepia(1) saturate(5) hue-rotate(-20deg)' },
    settle: { ms: 380, hz: 5, decay: 9 },
  }),
}
