import { letters } from '../lettering/svg'
import type { Look } from '../lettering/words'
import type { Power, Settings } from '../types'
import { INK, ease, noise, pop } from './brush'

const sfx: Record<Power, [text: string, look?: Look]> = {
  'arc-reactor': ['VWOOM!', { turn: -18, tilt: -5 }],
  'thunder-god': ['KRAKOOM!', { turn: 20, tilt: 4, bend: 10 }],
  'cosmic-infinity': ['SNAP!', { turn: -20, tilt: -7 }],
  'web-slinger': ['THWIP!', { turn: -24, skew: 18, tilt: -6 }],
  'mystic-portal': ['FWOOSH!', { turn: 22, bend: 16 }],
  'gamma-rage': ['SMASH!', { turn: 20, tilt: -5, lean: 14 }],
  vibranium: ['CLANG!', { turn: -18, tilt: 5 }],
  'chaos-magic': ['VOOSH!', { turn: 18, bend: 18, tilt: -4 }],
  symbiote: ['SPLAT!', { turn: -16, bend: -14, tilt: 4 }],
  'star-shield': ['WHANG!', { turn: -20, tilt: -6 }],
  'adamantium-claws': ['SNIKT!', { turn: -18, tilt: -9, skew: 14 }],
  'quantum-shrink': ['ZWIP!', { turn: 18, lean: -16, tilt: 5 }],
  'hellfire-rider': ['FWOOM!', { turn: 20, bend: 14, tilt: -5 }],
  'dark-vigilante': ['THWACK'],
  'speed-force': ['ZOOM'],
  'emerald-constructs': ['FORGED'],
  'solar-strength': ['KABOOM'],
  'amazon-warrior': ['CLASH'],
  'ocean-king': ['CRASH'],
  'chaos-carnival': ['HA HA HA'],
  'cosmic-tyrant': ['KNEEL'],
  'absolute-zero': ['FREEZE'],
  'poison-garden': ['BLOOM'],
  'emerald-archer': ['THUNK'],
  'fear-toxin': ['SCREAM'],
  chakra: ['バシュッ', { turn: -16, skew: 14 }],
  'dragon-ball': ['ゴゴゴ', { turn: 14, lean: 14, tilt: -5 }],
  'demon-slayer': ['ズバッ', { turn: -18, tilt: -8, skew: 12 }],
  'jujutsu-kaisen': ['バチッ', { turn: 18, tilt: 6 }],
  'one-piece': ['ドン!', { turn: -14, tilt: -8 }],
  'attack-on-titan': ['ザシュッ', { turn: -20, skew: 16 }],
  bleach: ['ズバァン', { turn: -20, tilt: -7, skew: 14 }],
  'solo-leveling': ['ズズズ', { turn: 16, lean: 14 }],
  'my-hero-academia': ['ドカン!', { turn: -20, tilt: -6 }],
  'chainsaw-man': ['ギャリリ', { turn: 18, tilt: -5, skew: 10 }],
  'hunter-x-hunter': ['ビリリッ', { turn: -16, tilt: 5 }],
  'classic-anime': ['キラッ', { turn: 14, tilt: -6 }],
  'one-punch-man': ['ドゴン!', { turn: -18, tilt: -8 }],
  jojo: ['ドドド', { turn: 16, lean: 12, tilt: 6 }],
  'fullmetal-alchemist': ['バチバチ', { turn: -14, tilt: 4 }],
  'sailor-moon': ['キラン', { turn: -14, bend: 14, tilt: -5 }],
}
type Sprite = { image: HTMLCanvasElement; w: number; h: number }
const sprites = new Map<string, Sprite>()
const SCALE = 2

function canvas(w: number, h: number) {
  const image = document.createElement('canvas')
  image.width = Math.ceil(w * SCALE)
  image.height = Math.ceil(h * SCALE)
  const c = image.getContext('2d')!
  c.scale(SCALE, SCALE)
  return { image, c }
}
/** A title card: condensed capitals on a slab of shadow, with the light catching one edge. */
function card(text: string, s: Settings): Sprite {
  const size = 58,
    gap = 4,
    font = `700 ${size}px Teko, "Barlow Condensed", Impact, sans-serif`
  const probe = canvas(1, 1).c
  probe.font = font
  const widths = [...text].map((l) => probe.measureText(l).width + gap)
  const wide = widths.reduce((a, b) => a + b, 0) - gap,
    w = wide + 64,
    h = 70
  const { image, c } = canvas(w, h)
  const slab = (dx: number, dy: number) =>
    new Path2D(`M${18 + dx} ${6 + dy}H${w - 6 + dx}L${w - 18 + dx} ${h - 8 + dy}H${6 + dx}Z`)
  c.fillStyle = s.secondary
  c.fill(slab(0, 5))
  c.fillStyle = INK.dc
  c.fill(slab(0, 0))
  c.font = font
  c.textBaseline = 'alphabetic'
  let x = 32
  for (const [i, l] of [...text].entries()) {
    c.fillStyle = '#f4f6ff'
    c.fillText(l, x, 53)
    x += widths[i]
  }
  // One lit band across the lower third of the letters.
  c.globalCompositeOperation = 'source-atop'
  c.globalAlpha = 0.9
  c.fillStyle = s.secondary
  c.globalCompositeOperation = 'multiply'
  c.fillRect(24, 38, w - 48, 15)
  return { image, w, h }
}
function lettered(text: string, look: Look, s: Settings): Sprite {
  const anime = s.universe === 'anime',
    ink = INK[s.universe]
  const glyphs = letters({ id: s.power, text, ...look })
  const x0 = Math.min(...glyphs.map((g) => g.box.x0)) - 10,
    y0 = Math.min(...glyphs.map((g) => g.box.y0)) - 10
  const w = Math.max(...glyphs.map((g) => g.box.x1)) - x0 + 18,
    h = Math.max(...glyphs.map((g) => g.box.y1)) - y0 + 20
  const { image, c } = canvas(w, h)
  c.translate(-x0, -y0)
  c.lineJoin = 'round'
  const coat = (color: string | CanvasGradient, grow: number, dx = 0, dy = 0) => {
    c.save()
    c.translate(dx, dy)
    c.fillStyle = c.strokeStyle = color
    for (const g of glyphs) {
      const p = new Path2D(g.d)
      c.lineCap = g.brush ? 'round' : 'square'
      c.miterLimit = 2.6
      c.lineJoin = g.brush || grow ? 'round' : 'miter'
      if (g.w + grow) {
        c.lineWidth = g.w + grow
        c.stroke(p)
      }
      if (g.brush) c.fill(p)
    }
    c.restore()
  }
  if (anime) {
    coat(s.secondary, 15, 6, 7)
    coat('#fff', 17)
    coat(ink, 1)
  } else {
    coat(ink, 25, 6, 8)
    coat('#fffdf4', 23)
    // The colour plate lands a little off the black one, like cheap print.
    coat(s.primary, 13, -3, 3)
    coat(ink, 12)
    const shade = c.createLinearGradient(0, y0 + 14, 0, y0 + h - 14)
    const [top, low] = s.secondary === '#988ae6' ? ['#c9beff', '#7a69da'] : ['#fff3a8', s.secondary]
    shade.addColorStop(0.1, top)
    shade.addColorStop(0.62, low)
    coat(shade, 0)
  }
  return { image, w, h }
}
export function sprite(s: Settings): Sprite {
  const key = [s.power, s.primary, s.secondary].join()
  let made = sprites.get(key)
  if (!made) {
    const [text, look = {}] = sfx[s.power]
    made = s.universe === 'dc' ? card(text, s) : lettered(text, look, s)
    if (sprites.size > 60) sprites.delete(sprites.keys().next().value!)
    sprites.set(key, made)
  }
  return made
}

export interface Shout {
  s: Settings
  x: number
  y: number
  size: number
  start: number
  ttl: number
  seed: number
}
export function shout(c: CanvasRenderingContext2D, w: Shout, now: number) {
  const age = now - w.start,
    t = age / w.ttl
  if (t >= 1) return false
  if (t < 0) return true
  const { image, w: iw, h: ih } = sprite(w.s)
  const k = w.size / ih,
    calm = w.s.reducedFlash
  c.save()
  c.translate(w.x, w.y)
  if (w.s.universe === 'dc') {
    // Wipes on behind a hard edge, then splits along a diagonal.
    const open = ease(t * 5),
      part = t > 0.78 ? ((t - 0.78) / 0.22) ** 2 : 0
    c.scale(k, k)
    for (const d of [-1, 1]) {
      c.save()
      c.globalAlpha = 1 - part
      c.translate(d * part * 46, d * part * 5)
      c.beginPath()
      const L = -iw / 2 - 2,
        R = L + (iw + 4) * open
      c.moveTo(L, 9)
      c.lineTo(R, -7)
      c.lineTo(R, d * ih)
      c.lineTo(L, d * ih)
      c.closePath()
      c.clip()
      c.drawImage(image, -iw / 2, -ih / 2, iw, ih)
      c.restore()
    }
  } else if (w.s.universe === 'anime') {
    // Held drawings: one oversized smear, one squash, then a boil until it snaps shut.
    const frame = Math.floor(age / 83),
      last = Math.floor(w.ttl / 83) - 1
    const [sx, sy] = calm
      ? [1, 1]
      : frame === 0
        ? [1.5, 0.72]
        : frame === 1
          ? [0.9, 1.14]
          : frame >= last
            ? [1.12, 0.3]
            : [1, 1]
    c.rotate(calm ? 0 : (noise(frame, w.seed) - 0.5) * 0.05)
    c.scale(k * sx, k * sy)
    c.drawImage(image, -iw / 2, -ih / 2, iw, ih)
  } else {
    const slam = calm ? 1 : t < 0.1 ? 2.1 - 11 * t : t < 0.24 ? 0.94 + 0.06 * pop((t - 0.1) * 1.4, 0.16) : 1
    const leave = t > 0.84 ? 1 - ((t - 0.84) / 0.16) ** 2 : 1
    const rattle = calm || t < 0.1 || t > 0.34 ? 0 : (noise(Math.floor(age / 33), w.seed) - 0.5) * 7
    c.translate(rattle, -rattle * 0.6)
    c.scale(k * slam * leave, k * slam * leave)
    c.drawImage(image, -iw / 2, -ih / 2, iw, ih)
  }
  c.restore()
  return true
}
