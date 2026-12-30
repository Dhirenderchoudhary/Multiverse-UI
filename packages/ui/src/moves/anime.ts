import type { Move, Pose } from './engine'
import type { PowerOf } from '../powers'

export const anime: Record<PowerOf<'anime'>, Move> = {
  // Splits into shadow clones that dash both ways, then they slam back into one.
  chakra: () => ({
    hit: 235,
    poses: [
      { at: 55, sx: 0.82, sy: 0.84, r: -6, ease: 'out' },
      { at: 125, x: -66, sx: 1.12, sy: 0.9, r: -10, lean: 10, ease: 'io' },
      { at: 190, x: 66, sx: 1.12, sy: 0.9, r: 10, lean: -10, ease: 'in' },
      { at: 235, sx: 1.3, sy: 0.72, ease: 'cut' },
      { at: 285, sx: 1.3, sy: 0.72, ease: 'over' },
      { at: 370, y: -14, sx: 0.88, sy: 1.16, r: 5 },
    ],
    echo: { count: 3, gap: 42 },
    settle: { ms: 380, hz: 6, decay: 8 },
  }),
  // Trembles harder and harder as it powers up. Then it leaves the ground.
  'dragon-ball': () => ({
    hit: 215,
    poses: [
      ...Array.from({ length: 8 }, (_, i): Pose => {
        const k = (i + 1) / 8
        return {
          at: 20 + i * 21,
          x: (i % 2 ? 1 : -1) * (1.5 + k * 5),
          y: k * 7,
          sx: 1 + k * 0.12,
          sy: 1 - k * 0.16,
          filter: `brightness(${1 + k * 0.45}) saturate(${1 + k * 0.4})`,
          ease: 'cut',
        }
      }),
      { at: 190, y: 12, sx: 1.24, sy: 0.66, filter: 'brightness(1.6) saturate(1.5)', ease: 'in' },
      { at: 240, y: -66, sx: 0.76, sy: 1.55, filter: 'brightness(1.5) saturate(1.5)', ease: 'out' },
      { at: 400, y: -84, sx: 1.04, sy: 1.02, filter: 'brightness(1.25)', ease: 'in' },
      { at: 500, y: 8, sx: 1.3, sy: 0.68, ease: 'over' },
      { at: 590, y: -10, sx: 0.92, sy: 1.12 },
    ],
    echo: { count: 2, gap: 34, filter: 'brightness(1.5) saturate(1.8)' },
  }),
  // Drawn into a single point. A beat of nothing. Then all of it at once.
  'jujutsu-kaisen': () => ({
    hit: 235,
    poses: [
      { at: 45, sx: 1.1, sy: 1.1, r: 4, ease: 'in' },
      { at: 165, sx: 0.07, sy: 0.12, r: -70, filter: 'brightness(.3) saturate(2)', ease: 'cut' },
      { at: 232, sx: 0.07, sy: 0.12, r: -70, filter: 'brightness(3)', ease: 'out' },
      { at: 300, sx: 1.6, sy: 1.55, r: 7, filter: 'saturate(1.6)', ease: 'io' },
      { at: 390, sx: 0.84, sy: 0.86, r: -4, ease: 'io' },
      { at: 470, sx: 1.09, sy: 1.08, r: 2 },
    ],
  }),
  // One unbroken stroke, like water finding its way downhill.
  'demon-slayer': () => ({
    hit: 200,
    poses: [
      { at: 80, x: -44, y: 12, r: -20, lean: 12, sx: 1.05, ease: 'io' },
      { at: 200, x: -8, y: -36, r: 16, lean: -14, sx: 1.18, sy: 0.9, ease: 'linear' },
      { at: 290, x: 54, y: 4, r: 26, lean: -10, sx: 1.08, ease: 'io' },
      { at: 410, x: 10, y: 24, r: -12, lean: 8, ease: 'io' },
      { at: 520, x: -20, y: -6, r: -9, lean: 5 },
    ],
    echo: { count: 3, gap: 46, filter: 'hue-rotate(-14deg) brightness(1.25)' },
    settle: { ms: 640, hz: 2.6, decay: 5 },
  }),
  // Rubber. Pulled far back, then the whole thing snaps forward.
  'one-piece': () => ({
    hit: 240,
    poses: [
      { at: 140, x: -46, sx: 1.55, sy: 0.62, lean: 8, ease: 'linear' },
      { at: 190, x: -54, sx: 1.68, sy: 0.56, lean: 12, ease: 'in' },
      { at: 240, x: 62, sx: 1.7, sy: 0.55, lean: -14, ease: 'out' },
      { at: 300, x: 66, sx: 0.58, sy: 1.46, ease: 'io' },
      { at: 400, x: -24, sx: 1.36, sy: 0.76, lean: 8, ease: 'io' },
      { at: 490, x: 12, sx: 0.84, sy: 1.18, lean: -4 },
    ],
    settle: { ms: 560, hz: 5, decay: 5.5 },
  }),
  // A hook bites, the line goes tight, and it swings through on the cable.
  'attack-on-titan': () => ({
    hit: 120,
    poses: [
      { at: 50, y: 8, sx: 1.1, sy: 0.8, ease: 'cut' },
      { at: 120, x: -12, y: 4, r: -20, sx: 1.12, sy: 0.88, ease: 'out' },
      { at: 210, x: 78, y: -54, r: 38, sx: 1.12, sy: 0.92, ease: 'io' },
      { at: 310, x: 14, y: 22, r: 4, sx: 1.22, sy: 0.84, ease: 'io' },
      { at: 420, x: -66, y: -40, r: -34, ease: 'io' },
      { at: 520, x: -6, y: 14, r: 6, sx: 1.16, sy: 0.82 },
    ],
    settle: { ms: 420, hz: 4, decay: 7 },
  }),
  // A held breath. The cut has already happened.
  bleach: () => ({
    hit: 130,
    poses: [
      { at: 60, sx: 0.88, sy: 0.88, filter: 'brightness(.55) contrast(1.4)', ease: 'cut' },
      { at: 118, sx: 0.88, sy: 0.88, filter: 'brightness(.2) contrast(1.8)', ease: 'cut' },
      { at: 130, ease: 'cut' },
      { at: 560, ease: 'cut' },
      { at: 566, sx: 1.12, sy: 0.84, ease: 'out' },
      { at: 620, sx: 0.96, sy: 1.05 },
    ],
    cut: { from: 132, until: 562, angle: -24, slide: 34, gap: 9 },
    settle: { ms: 260, hz: 7, decay: 12 },
  }),
  // Sinks into its own shadow, then stands up out of it.
  'solo-leveling': ({ h }) => ({
    hit: 250,
    poses: [
      { at: 150, y: h * 0.62, sx: 1.4, sy: 0.05, filter: 'brightness(.12) saturate(2)', ease: 'cut' },
      { at: 245, y: h * 0.62, sx: 1.5, sy: 0.05, filter: 'brightness(.05)', ease: 'out' },
      { at: 370, y: -40, sx: 0.84, sy: 1.5, filter: 'brightness(.35) saturate(2)', ease: 'io' },
      { at: 520, y: -26, sx: 0.98, sy: 1.08, filter: 'brightness(1.5) saturate(1.4)', ease: 'in' },
      { at: 610, y: 4, sx: 1.08, sy: 0.9 },
    ],
    settle: { ms: 320, hz: 4, decay: 10 },
  }),
  // Winds up low, then the uppercut takes it off the card.
  'my-hero-academia': () => ({
    hit: 215,
    poses: [
      { at: 110, x: -40, y: 28, r: 18, sx: 0.84, sy: 0.86, ease: 'linear' },
      { at: 170, x: -48, y: 33, r: 23, sx: 0.8, sy: 0.82, filter: 'brightness(1.4)', ease: 'in' },
      { at: 215, x: 46, y: -48, r: -26, sx: 1.5, sy: 1.3, filter: 'brightness(1.6)', ease: 'cut' },
      { at: 275, x: 50, y: -52, r: -28, sx: 1.36, sy: 1.26, ease: 'io' },
      { at: 390, x: -14, y: 12, r: 9, sx: 0.92, sy: 0.9, ease: 'io' },
      { at: 470, x: 5, y: -5, r: -4, sx: 1.05, sy: 1.05 },
    ],
    echo: { count: 2, gap: 26, filter: 'brightness(1.5) hue-rotate(30deg)' },
  }),
  // Two pulls on the cord. The third one catches.
  'chainsaw-man': ({ seed }) => ({
    hit: 170,
    poses: [
      { at: 40, y: 9, r: 4, sy: 0.9, ease: 'over' },
      { at: 80, ease: 'out' },
      { at: 125, y: 13, r: -5, sy: 0.84, ease: 'in' },
      ...Array.from({ length: 19 }, (_, i): Pose => {
        const k = Math.min(1, (20 - i) / 9),
          side = i % 2 ? 1 : -1
        return {
          at: 165 + i * 19,
          x: side * (6 + ((i * 7 + seed) % 6)) * k,
          y: (((i * 5) % 7) - 3) * 2.4 * k - 5 * k,
          r: side * (3 + ((i * 3) % 5)) * k,
          sx: 1 + 0.12 * k,
          sy: 1 + (i % 3 ? 0.1 : -0.08) * k,
          filter: i < 4 ? 'brightness(1.4) contrast(1.2)' : undefined,
          ease: 'cut',
        }
      }),
      { at: 530, x: 4, r: 3, sx: 1.05, sy: 0.95 },
    ],
    settle: { ms: 260, hz: 9, decay: 11 },
  }),
  // Gum. It sticks above, stretches, and cannot decide which way to snap.
  'hunter-x-hunter': () => ({
    hit: 245,
    poses: [
      { at: 60, y: 12, sx: 1.18, sy: 0.74, ease: 'out' },
      { at: 180, y: -46, sx: 0.58, sy: 2.05, lean: 7, ease: 'in' },
      { at: 245, y: 34, sx: 1.56, sy: 0.46, lean: -5, ease: 'out' },
      { at: 370, y: -40, sx: 0.7, sy: 1.62, lean: -7, ease: 'io' },
      { at: 480, y: 20, sx: 1.32, sy: 0.68, lean: 4, ease: 'io' },
      { at: 590, y: -14, sx: 0.86, sy: 1.22 },
    ],
    settle: { ms: 760, hz: 4.2, decay: 4.4 },
  }),
  // Hops, turns once in the air, lands in a pose and holds it for the camera.
  'classic-anime': () => ({
    hit: 250,
    poses: [
      { at: 55, y: 10, sx: 1.16, sy: 0.76, ease: 'out' },
      { at: 160, y: -36, sx: 0.96, sy: 1.12, flip: 180, ease: 'linear' },
      { at: 249, y: -42, sx: 1.08, sy: 1.12, flip: 360, ease: 'cut' },
      { at: 250, y: -42, sx: 1.08, sy: 1.12, filter: 'brightness(1.35)', ease: 'in' },
      { at: 330, y: 8, sx: 1.26, sy: 0.74, r: 0, ease: 'over' },
      { at: 420, y: -6, sx: 1.12, sy: 1.14, r: -11, filter: 'brightness(1.2)', ease: 'linear' },
      { at: 600, y: -7, sx: 1.13, sy: 1.15, r: -12 },
    ],
    settle: { ms: 380, hz: 4.6, decay: 9 },
  }),
  // Bored. Then one straight right, and it is bored again.
  'one-punch-man': ({ w }) => ({
    hit: 190,
    poses: [
      { at: 60, ease: 'io' },
      { at: 150, x: -26, sx: 0.8, sy: 1.06, r: -5, ease: 'in' },
      { at: 190, x: w * 0.36, sx: 1.55, sy: 0.7, lean: -14, filter: 'brightness(1.7)', ease: 'cut' },
      { at: 330, x: w * 0.36, sx: 1.5, sy: 0.72, lean: -14, ease: 'io' },
      { at: 560, x: 0 },
    ],
    settle: { ms: 200, hz: 4, decay: 14 },
  }),
  // Stands like nobody stands. Then it is everywhere at once.
  jojo: ({ seed }) => ({
    hit: 180,
    poses: [
      { at: 90, r: -17, lean: 16, sx: 0.94, sy: 1.14, ease: 'cut' },
      {
        at: 180,
        r: -17,
        lean: 16,
        sx: 0.94,
        sy: 1.14,
        filter: 'hue-rotate(60deg) contrast(1.3)',
        ease: 'cut',
      },
      ...Array.from({ length: 14 }, (_, i): Pose => ({
        at: 200 + i * 30,
        x: Math.sin(i * 2.6 + seed) * 20,
        y: Math.cos(i * 3.7 + seed) * 12,
        r: Math.sin(i * 1.9 + seed) * 7,
        sx: i % 2 ? 1.14 : 0.94,
        sy: i % 2 ? 0.92 : 1.1,
        filter: i % 4 ? 'none' : 'brightness(1.5)',
        ease: 'cut',
      })),
      { at: 640, r: 14, lean: -16, sx: 1.12, sy: 1.12, ease: 'over' },
      { at: 860, r: 15, lean: -17, sx: 1.13, sy: 1.13 },
    ],
    echo: { count: 2, gap: 40, filter: 'hue-rotate(-50deg) saturate(2)' },
    settle: { ms: 260, hz: 5, decay: 12 },
  }),
  // Taken apart, understood, put back together.
  'fullmetal-alchemist': () => ({
    hit: 170,
    poses: [
      { at: 80, sx: 1.08, sy: 0.9, y: 5, ease: 'in' },
      { at: 170, sx: 0.5, sy: 0.5, r: 45, filter: 'brightness(2.4) saturate(.4)', ease: 'cut' },
      { at: 260, sx: 0.62, sy: 0.4, r: 90, filter: 'brightness(1.9) saturate(.3)', ease: 'cut' },
      { at: 350, sx: 0.4, sy: 0.72, r: 135, filter: 'brightness(2.3) saturate(.3)', ease: 'cut' },
      { at: 440, sx: 0.6, sy: 0.6, r: 180, filter: 'brightness(2.6) saturate(.4)', ease: 'cut' },
      { at: 441, sx: 0.6, sy: 0.6, r: 0, filter: 'brightness(2.6) saturate(.4)', ease: 'out' },
      { at: 580, y: -18, sx: 1.3, sy: 1.3, filter: 'brightness(1.3)', ease: 'in' },
      { at: 680, y: 6, sx: 1.12, sy: 0.84 },
    ],
    settle: { ms: 320, hz: 6, decay: 10 },
  }),
  // Rises, twirls twice, and lands on one foot.
  'sailor-moon': () => ({
    hit: 170,
    poses: [
      { at: 80, y: 9, sx: 1.12, sy: 0.82, ease: 'out' },
      { at: 170, y: -18, flip: 60, sx: 0.98, sy: 1.08, filter: 'brightness(1.3)', ease: 'linear' },
      { at: 420, y: -44, flip: 360, r: -6, filter: 'brightness(1.5) hue-rotate(40deg)', ease: 'linear' },
      { at: 680, y: -46, flip: 720, r: 6, filter: 'brightness(1.4) hue-rotate(-30deg)', ease: 'cut' },
      { at: 681, y: -46, flip: 0.01, r: 6, filter: 'brightness(1.4)', ease: 'in' },
      { at: 820, y: 7, sx: 1.18, sy: 0.8, ease: 'over' },
      { at: 940, y: -6, r: -9, sx: 1.04, sy: 1.08, ease: 'io' },
    ],
    echo: { count: 2, gap: 60, filter: 'hue-rotate(50deg) saturate(1.5)' },
    settle: { ms: 420, hz: 4, decay: 7 },
  }),
}
