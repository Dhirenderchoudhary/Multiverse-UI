import type { Power, Gesture, Settings } from './types'

/** body: wave, start Hz, end Hz, seconds, level. */
type Body = readonly [OscillatorType, number, number, number, number]
/** noise: filter, start Hz, end Hz, resonance, seconds, level, delay, attack. */
type Hiss = readonly [BiquadFilterType, number, number, number, number, number, number?, number?]
type Recipe = { body: readonly Body[]; hiss: readonly Hiss[]; echo: number }
const recipes = {
  thud: {
    body: [['sine', 150, 38, 0.32, 1]],
    hiss: [
      ['lowpass', 1800, 160, 0.7, 0.16, 0.8],
      ['bandpass', 2600, 900, 0.8, 0.03, 0.5],
    ],
    echo: 0.18,
  },
  boom: {
    body: [['sine', 118, 26, 0.95, 1.2]],
    hiss: [
      ['lowpass', 2600, 70, 0.6, 1.1, 1.1],
      ['bandpass', 3400, 500, 0.6, 0.06, 0.7],
      ['lowpass', 420, 60, 1.2, 1.5, 0.55, 0.08, 0.09],
    ],
    echo: 0.5,
  },
  zap: {
    body: [['sawtooth', 1900, 70, 0.17, 0.3]],
    hiss: [
      ['bandpass', 5200, 1400, 2.4, 0.09, 1],
      ['bandpass', 3400, 2100, 5, 0.05, 0.9, 0.07],
      ['bandpass', 4600, 900, 4, 0.12, 0.8, 0.13],
    ],
    echo: 0.35,
  },
  slash: {
    body: [['triangle', 2900, 480, 0.12, 0.16]],
    hiss: [
      ['bandpass', 1100, 8200, 1.5, 0.13, 1, 0, 0.05],
      ['highpass', 6800, 4200, 0.8, 0.26, 0.42, 0.09],
    ],
    echo: 0.42,
  },
  whoosh: {
    body: [['sine', 92, 170, 0.32, 0.2]],
    hiss: [
      ['bandpass', 380, 2300, 1.3, 0.24, 0.9, 0, 0.12],
      ['bandpass', 2100, 340, 1.1, 0.3, 0.7, 0.18, 0.02],
    ],
    echo: 0.2,
  },
  beam: {
    body: [['sawtooth', 260, 88, 0.42, 0.34]],
    hiss: [
      ['bandpass', 900, 3100, 3, 0.36, 0.8, 0, 0.02],
      ['lowpass', 900, 120, 0.8, 0.3, 0.9],
    ],
    echo: 0.4,
  },
  splash: {
    body: [['sine', 210, 720, 0.13, 0.35]],
    hiss: [
      ['lowpass', 5200, 420, 0.7, 0.62, 0.95, 0, 0.03],
      ['bandpass', 1300, 2900, 2, 0.24, 0.45, 0.16, 0.05],
    ],
    echo: 0.3,
  },
  clang: {
    body: [
      ['triangle', 523, 519, 1.1, 0.5],
      ['sine', 1417, 1411, 0.8, 0.28],
      ['sine', 2843, 2835, 0.45, 0.16],
    ],
    hiss: [['bandpass', 6200, 3000, 1, 0.03, 1]],
    echo: 0.55,
  },
  pop: {
    body: [['sine', 340, 920, 0.07, 0.8]],
    hiss: [['highpass', 3000, 3000, 0.7, 0.02, 0.5]],
    echo: 0.08,
  },
  sparkle: {
    body: [
      ['sine', 1568, 1568, 0.5, 0.26],
      ['sine', 2349, 2349, 0.42, 0.2],
      ['sine', 3136, 3136, 0.7, 0.16],
    ],
    hiss: [['highpass', 9000, 7000, 0.7, 0.3, 0.12]],
    echo: 0.6,
  },
  saw: {
    body: [['sawtooth', 74, 128, 0.62, 0.55]],
    hiss: [
      ['bandpass', 1900, 3300, 5, 0.6, 0.9, 0, 0.05],
      ['highpass', 5200, 6200, 1, 0.5, 0.3],
    ],
    echo: 0.15,
  },
  rise: {
    body: [['sine', 74, 420, 0.95, 0.42]],
    hiss: [['bandpass', 260, 2700, 3.2, 0.95, 0.42, 0, 0.7]],
    echo: 0.25,
  },
  snap: {
    body: [['triangle', 1250, 280, 0.035, 0.7]],
    hiss: [
      ['bandpass', 2500, 1700, 1.6, 0.035, 1.6],
      ['bandpass', 1500, 1200, 2, 0.05, 0.7, 0.012],
    ],
    echo: 0.75,
  },
  dust: {
    body: [['sine', 190, 60, 0.9, 0.1]],
    hiss: [['bandpass', 3600, 700, 0.8, 1.2, 0.36, 0, 0.35]],
    echo: 0.5,
  },
  boing: {
    body: [['triangle', 130, 410, 0.26, 0.7]],
    hiss: [['lowpass', 700, 300, 1, 0.06, 0.4]],
    echo: 0.1,
  },
  portal: {
    body: [['triangle', 120, 330, 0.7, 0.3]],
    hiss: [
      ['bandpass', 700, 3000, 5, 0.7, 0.55, 0, 0.2],
      ['highpass', 6000, 3600, 1, 0.6, 0.25, 0.05],
    ],
    echo: 0.5,
  },
} as const satisfies Record<string, Recipe>
export type Cue = keyof typeof recipes
const voices: Record<Power, Cue> = {
  'arc-reactor': 'beam',
  'web-slinger': 'whoosh',
  'thunder-god': 'zap',
  'gamma-rage': 'boom',
  'mystic-portal': 'portal',
  vibranium: 'clang',
  'chaos-magic': 'portal',
  'cosmic-infinity': 'snap',
  symbiote: 'splash',
  'star-shield': 'clang',
  'adamantium-claws': 'slash',
  'quantum-shrink': 'boing',
  'hellfire-rider': 'boom',
  'dark-vigilante': 'thud',
  'solar-strength': 'boom',
  'speed-force': 'zap',
  'emerald-constructs': 'clang',
  'amazon-warrior': 'slash',
  'ocean-king': 'splash',
  'chaos-carnival': 'boing',
  'cosmic-tyrant': 'boom',
  'absolute-zero': 'sparkle',
  'poison-garden': 'whoosh',
  'emerald-archer': 'thud',
  'fear-toxin': 'dust',
  chakra: 'pop',
  'dragon-ball': 'boom',
  'jujutsu-kaisen': 'thud',
  'demon-slayer': 'splash',
  'one-piece': 'boing',
  'attack-on-titan': 'slash',
  bleach: 'slash',
  'solo-leveling': 'portal',
  'my-hero-academia': 'boom',
  'chainsaw-man': 'saw',
  'hunter-x-hunter': 'zap',
  'classic-anime': 'sparkle',
  'one-punch-man': 'boom',
  jojo: 'thud',
  'fullmetal-alchemist': 'zap',
  'sailor-moon': 'sparkle',
}
type Desk = { ctx: AudioContext; out: AudioNode; room: AudioNode; grit: AudioBuffer }
let desk: Desk | undefined,
  last = 0
function open(): Desk {
  if (desk) return desk
  const ctx = new AudioContext(),
    rate = ctx.sampleRate
  const grit = ctx.createBuffer(1, rate * 2, rate),
    data = grit.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  // Everything passes one limiter, so many hits at once get denser and never clip.
  const out = ctx.createDynamicsCompressor()
  out.threshold.value = -16
  out.ratio.value = 7
  out.attack.value = 0.002
  out.release.value = 0.16
  out.connect(ctx.destination)
  const room = ctx.createConvolver(),
    tail = ctx.createBuffer(2, rate * 1.3, rate)
  for (const side of [0, 1]) {
    const wave = tail.getChannelData(side)
    for (let i = 0; i < wave.length; i++) wave[i] = (Math.random() * 2 - 1) * (1 - i / wave.length) ** 3.4
  }
  room.buffer = tail
  const level = ctx.createGain()
  level.gain.value = 0.5
  room.connect(level).connect(out)
  return (desk = { ctx, out, room, grit })
}
function play(name: Cue, volume: number, rate: number) {
  const { ctx, out, room, grit } = open()
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  const { body, hiss, echo }: Recipe = recipes[name]
  const t = ctx.currentTime + 0.002,
    bend = rate * (0.95 + Math.random() * 0.1)
  const bus = ctx.createGain(),
    wet = ctx.createGain()
  bus.gain.value = Math.min(1, volume)
  wet.gain.value = echo
  bus.connect(out)
  bus.connect(wet).connect(room)
  const shape = (level: number, start: number, attack: number, end: number) => {
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0.0001, start)
    amp.gain.linearRampToValueAtTime(level, start + attack)
    amp.gain.exponentialRampToValueAtTime(0.0001, end)
    amp.connect(bus)
    return amp
  }
  for (const [type, from, to, seconds, level] of body) {
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(from * bend, t)
    osc.frequency.exponentialRampToValueAtTime(to * bend, t + seconds)
    osc.connect(shape(level * 0.6, t, 0.004, t + seconds))
    osc.start(t)
    osc.stop(t + seconds)
  }
  for (const [type, from, to, q, seconds, level, delay = 0, attack = 0.003] of hiss) {
    const source = ctx.createBufferSource(),
      band = ctx.createBiquadFilter(),
      start = t + delay
    source.buffer = grit
    band.type = type
    band.Q.value = q
    band.frequency.setValueAtTime(from * bend, start)
    band.frequency.exponentialRampToValueAtTime(to * bend, start + seconds)
    source.connect(band).connect(shape(level * 0.75, start, attack, start + seconds))
    source.start(start, Math.random())
    source.stop(start + seconds)
  }
}
/** One sound inside a longer act. */
export function cue(s: Settings, name: Cue, gain = 1, rate = 1) {
  if (!s.sound || !s.volume || typeof AudioContext === 'undefined') return
  play(name, s.volume * gain * 1.5, rate)
}
export function sound(s: Settings, g: Gesture) {
  if (
    !s.sound ||
    !s.volume ||
    typeof AudioContext === 'undefined' ||
    g.phase === 'trail' ||
    g.phase === 'hover'
  )
    return
  const now = performance.now()
  if (g.phase === 'change' && now - last < 60) return
  if (g.phase === 'press') {
    open()
    return
  }
  last = now
  if (g.phase === 'charge') play('rise', s.volume * 0.7, 1)
  else if (g.phase === 'change') play('pop', s.volume * 0.35, 0.8 + (g.x / innerWidth) * 0.9)
  // Every hit in a combo climbs a little in pitch.
  else play(voices[s.power], s.volume * 1.4, 1 + 0.07 * Math.max(0, (g.combo || 1) - 1))
}
