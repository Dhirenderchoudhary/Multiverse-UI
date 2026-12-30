import type { Power, Gesture, Settings } from './types'

const cues = {
  electric: [1200, 80, 0.16, 'sawtooth', 0.7],
  charge: [120, 820, 0.54, 'sine', 0.04],
  lock: [820, 140, 0.09, 'square', 0.24],
  portal: [170, 760, 0.58, 'triangle', 0.27],
  wind: [290, 110, 0.26, 'sine', 0.76],
  splash: [360, 1540, 0.34, 'sine', 0.39],
  slash: [1620, 120, 0.19, 'triangle', 0.65],
  impact: [144, 34, 0.27, 'triangle', 0.52],
  pulse: [840, 375, 0.4, 'sine', 0.04],
  explosion: [98, 25, 0.52, 'sawtooth', 0.75],
  teleport: [520, 1980, 0.15, 'sine', 0.15],
} as const
const voices: Record<Power, keyof typeof cues> = {
  'arc-reactor': 'lock',
  'web-slinger': 'wind',
  'thunder-god': 'electric',
  'gamma-rage': 'impact',
  'mystic-portal': 'portal',
  vibranium: 'pulse',
  'chaos-magic': 'wind',
  'cosmic-infinity': 'teleport',
  symbiote: 'splash',
  'dark-vigilante': 'lock',
  'solar-strength': 'explosion',
  'speed-force': 'electric',
  'emerald-constructs': 'pulse',
  'amazon-warrior': 'slash',
  'ocean-king': 'splash',
  'chaos-carnival': 'teleport',
  'cosmic-tyrant': 'impact',
  chakra: 'teleport',
  'dragon-ball': 'explosion',
  'jujutsu-kaisen': 'impact',
  'demon-slayer': 'splash',
  'one-piece': 'wind',
  'attack-on-titan': 'lock',
  bleach: 'slash',
  'solo-leveling': 'portal',
  'my-hero-academia': 'electric',
  'chainsaw-man': 'slash',
  'hunter-x-hunter': 'charge',
  'classic-anime': 'impact',
}
let audio: AudioContext | undefined,
  noise: AudioBuffer | undefined,
  last = 0
export function sound(s: Settings, g: Gesture) {
  if (
    !s.sound ||
    !s.volume ||
    typeof AudioContext === 'undefined' ||
    g.phase === 'trail' ||
    g.phase === 'hover'
  )
    return
  if (g.phase === 'change' && performance.now() - last < 115) return
  const ctx = (audio ??= new AudioContext())
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  if (g.phase === 'press') return
  last = performance.now()
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  const [start, end, duration, type, mix] = cues[g.phase === 'charge' ? 'charge' : voices[s.power]]
  const t = ctx.currentTime,
    osc = ctx.createOscillator(),
    hiss = ctx.createBufferSource(),
    band = ctx.createBiquadFilter()
  const amp = ctx.createGain(),
    wet = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(start * (1 + Math.random() * 0.07), t)
  osc.frequency.exponentialRampToValueAtTime(end, t + duration)
  hiss.buffer = noise
  band.type = 'bandpass'
  band.frequency.setValueAtTime(start * 3, t)
  band.frequency.exponentialRampToValueAtTime(Math.max(120, end * 2), t + duration)
  wet.gain.value = mix * 2.5
  amp.gain.setValueAtTime(0, t)
  amp.gain.linearRampToValueAtTime(Math.min(1, s.volume) * (g.phase === 'change' ? 0.035 : 0.16), t + 0.009)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  hiss.connect(band).connect(wet).connect(amp)
  osc.connect(amp).connect(ctx.destination)
  osc.start()
  hiss.start()
  osc.stop(t + duration)
  hiss.stop(t + duration)
}
