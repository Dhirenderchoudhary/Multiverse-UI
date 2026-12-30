import type { EffectOptions, Power, Settings, Universe } from './types'

export const universes = { marvel: 'Marvel', dc: 'DC', anime: 'Anime' } as const
export const collections = {
  marvel: [
    'arc-reactor',
    'thunder-god',
    'cosmic-infinity',
    'web-slinger',
    'mystic-portal',
    'gamma-rage',
    'vibranium',
    'chaos-magic',
    'symbiote',
    'star-shield',
    'adamantium-claws',
    'quantum-shrink',
    'hellfire-rider',
  ],
  dc: [
    'dark-vigilante',
    'speed-force',
    'emerald-constructs',
    'solar-strength',
    'amazon-warrior',
    'ocean-king',
    'chaos-carnival',
    'cosmic-tyrant',
    'absolute-zero',
    'poison-garden',
    'emerald-archer',
    'fear-toxin',
  ],
  anime: [
    'chakra',
    'dragon-ball',
    'demon-slayer',
    'jujutsu-kaisen',
    'one-piece',
    'attack-on-titan',
    'bleach',
    'solo-leveling',
    'my-hero-academia',
    'chainsaw-man',
    'hunter-x-hunter',
    'classic-anime',
    'one-punch-man',
    'jojo',
    'fullmetal-alchemist',
    'sailor-moon',
  ],
} as const satisfies Record<Universe, readonly Power[]>
function theme(
  name: string,
  primary: string,
  secondary: string,
  stiffness: number,
  damping: number,
  gravity: number,
  duration: number,
  tilt: number,
) {
  return { name, primary, secondary, stiffness, damping, gravity, duration, tilt }
}
export const themes = {
  'arc-reactor': theme('Arc Reactor', '#f32b25', '#ffd351', 580, 32, 230, 600, 0),
  'web-slinger': theme('Web Slinger', '#e62935', '#92d7ff', 180, 9, 110, 920, 10),
  'mystic-portal': theme('Mystic Portal', '#ff7213', '#ffcd47', 260, 17, -20, 1150, 23),
  'thunder-god': theme('Thunder God', '#097cfa', '#45edff', 690, 19, 90, 510, -4),
  'gamma-rage': theme('Gamma Rage', '#59be19', '#bcfa38', 275, 13, 970, 850, -8),
  vibranium: theme('Vibranium', '#7337d7', '#c679ff', 460, 17, 25, 810, 3),
  'chaos-magic': theme('Chaos Magic', '#cc1546', '#ff759f', 145, 10, -190, 1160, -13),
  'cosmic-infinity': theme('Cosmic Infinity', '#812fff', '#e273ff', 226, 13, -54, 990, 7),
  symbiote: theme('Symbiote', '#343045', '#988ae6', 126, 8, 640, 1020, 11),
  'star-shield': theme('Star Shield', '#2459cf', '#ff3b3b', 610, 21, 210, 940, -9),
  'adamantium-claws': theme('Adamantium Claws', '#f2b600', '#2f57d8', 720, 24, 260, 700, 13),
  'quantum-shrink': theme('Quantum Shrink', '#d8232f', '#66e4ff', 300, 9, 0, 980, -5),
  'hellfire-rider': theme('Hellfire Rider', '#ff5200', '#ffcf2b', 350, 15, -420, 1000, 12),
  'dark-vigilante': theme('Dark Vigilante', '#252738', '#ffe038', 690, 42, -180, 670, 0),
  'solar-strength': theme('Solar Strength', '#205de8', '#ff3525', 415, 25, -95, 760, -6),
  'speed-force': theme('Speed Force', '#ed1d17', '#ffdd05', 910, 24, 84, 390, 14),
  'emerald-constructs': theme('Emerald Constructs', '#059a50', '#5affb4', 490, 32, 4, 800, 45),
  'amazon-warrior': theme('Amazon Warrior', '#c68013', '#ffe871', 387, 14, 470, 845, 19),
  'ocean-king': theme('Ocean King', '#058baf', '#52fcea', 169, 11, 420, 1140, -12),
  'chaos-carnival': theme('Chaos Carnival', '#8e13c0', '#94ff20', 310, 8, 286, 780, -24),
  'cosmic-tyrant': theme('Cosmic Tyrant', '#a6130e', '#ff6b42', 162, 19, 1160, 1060, 6),
  'absolute-zero': theme('Absolute Zero', '#1f78c8', '#bff1ff', 640, 38, 760, 1180, 0),
  'poison-garden': theme('Poison Garden', '#2b9440', '#ff5fae', 205, 13, 130, 1320, -7),
  'emerald-archer': theme('Emerald Archer', '#1f8a3c', '#d6f25c', 560, 27, 640, 940, 5),
  'fear-toxin': theme('Fear Toxin', '#a35a12', '#c8f03a', 140, 8, -60, 1240, -16),
  chakra: theme('Naruto', '#1586f9', '#ff9111', 530, 14, -50, 640, 17),
  'dragon-ball': theme('Dragon Ball', '#ed8a05', '#ffe82c', 265, 12, -550, 960, 4),
  'jujutsu-kaisen': theme('Jujutsu Kaisen', '#8c2bdb', '#ff2259', 396, 16, -10, 800, -11),
  'demon-slayer': theme('Demon Slayer', '#027cce', '#46edee', 188, 10, 295, 970, -21),
  'one-piece': theme('One Piece', '#f93525', '#ffdf29', 124, 6, 509, 1260, 15),
  'attack-on-titan': theme('Attack on Titan', '#48644a', '#e5b074', 340, 11, 890, 850, -18),
  bleach: theme('Bleach', '#262331', '#ff1429', 591, 17, 150, 565, -28),
  'solo-leveling': theme('Solo Leveling', '#6122eb', '#bc55ff', 195, 18, -380, 1380, 5),
  'my-hero-academia': theme('My Hero Academia', '#00985f', '#69ffdf', 421, 13, 320, 670, 9),
  'chainsaw-man': theme('Chainsaw Man', '#e44809', '#ffc224', 780, 14, 740, 655, -7),
  'hunter-x-hunter': theme('Hunter x Hunter', '#bd218e', '#61dcff', 152, 7, -121, 1050, 12),
  'classic-anime': theme('Classic Anime', '#e92942', '#ffe92a', 330, 11, 416, 720, 8),
  'one-punch-man': theme('One Punch Man', '#ffcc00', '#e8261c', 860, 30, 240, 820, 6),
  jojo: theme('JoJo', '#7a2fe0', '#ffd21f', 480, 10, 90, 980, -15),
  'fullmetal-alchemist': theme('Fullmetal Alchemist', '#c4202f', '#6fe6ff', 370, 21, 720, 1060, 3),
  'sailor-moon': theme('Sailor Moon', '#ff5aa6', '#ffe066', 175, 12, -40, 1240, 10),
} satisfies Record<Power, ReturnType<typeof theme>>
/** Corner radius each universe is drawn with unless a control asks for another. */
const corners: Record<Universe, number> = { marvel: 5, dc: 1, anime: 14 }
export function universeOf(power: Power): Universe {
  return (
    (Object.keys(collections) as Universe[]).find((u) =>
      (collections[u] as readonly Power[]).includes(power),
    ) ?? 'marvel'
  )
}
export function resolve(options: EffectOptions = {}): Settings {
  const power = options.power ?? collections[options.universe ?? 'marvel'][0]
  const universe = universeOf(power)
  const { name: _name, tilt: _tilt, ...character } = themes[power]
  return {
    ...character,
    particles: 32,
    intensity: 1,
    glow: 1,
    radius: 105,
    trail: 10,
    shake: 3,
    sound: false,
    volume: 0.35,
    reducedFlash: false,
    lettering: true,
    size: 1,
    rounding: corners[universe],
    ...options,
    power,
    universe,
  }
}
