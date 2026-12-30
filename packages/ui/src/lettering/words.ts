export const motions = [
  'pop',
  'slam',
  'zip',
  'slash',
  'zap',
  'rumble',
  'twinkle',
  'shake',
  'stretch',
  'spin',
] as const
export const backdrops = [
  'burst',
  'cloud',
  'speed',
  'slash',
  'bolt',
  'crack',
  'focus',
  'rumble',
  'sparkle',
  'ring',
  'splat',
] as const
export type Motion = (typeof motions)[number]
export type Backdrop = (typeof backdrops)[number]

/** `turn` and `lean` rotate the word plane in 3D (degrees), `tilt` rotates it flat, `bend` arches the baseline, `skew` italicizes. */
export interface Look {
  turn?: number
  lean?: number
  tilt?: number
  bend?: number
  skew?: number
}
interface WordDef extends Look {
  text: string
  lang: 'en' | 'ja'
  means: string
  motion: Motion
  back: Backdrop
  color: string
  bg: string
}
export interface Word extends WordDef {
  id: WordId
}

const red = '#f2412f',
  yellow = '#ffd23f',
  blue = '#2f7fe6',
  cyan = '#3cc8e8',
  pink = '#ff5c9e',
  orange = '#ff8a1f',
  green = '#2fc36b',
  purple = '#8c5cf6',
  lime = '#b8ee3c',
  steel = '#d6dee8',
  paper = '#fffaf0'

const en = (
  text: string,
  means: string,
  motion: Motion,
  back: Backdrop,
  color: string,
  bg: string,
  look: Look = {},
): WordDef => ({ text, lang: 'en', means, motion, back, color, bg, ...look })
const ja = (
  text: string,
  means: string,
  motion: Motion,
  back: Backdrop,
  color: string,
  bg: string,
  look: Look = {},
): WordDef => ({ text, lang: 'ja', means, motion, back, color, bg, ...look })

const defs = {
  boom: en('BOOM!', 'explosion', 'pop', 'cloud', yellow, red, { turn: -26, tilt: -6 }),
  pow: en('POW!', 'punch', 'slam', 'burst', red, yellow, { turn: 22, tilt: -8, lean: 10 }),
  crash: en('CRASH!', 'collision', 'shake', 'crack', yellow, blue, { turn: -18, tilt: 5 }),
  thwack: en('THWACK!', 'hard hit', 'slam', 'focus', orange, yellow, { turn: -30, tilt: -4 }),
  zap: en('ZAP!', 'electric shock', 'zap', 'bolt', cyan, yellow, { turn: 20, tilt: -10 }),
  whoosh: en('WHOOSH!', 'rushing air', 'zip', 'speed', blue, cyan, { turn: -28, skew: 24 }),
  bam: en('BAM!', 'impact', 'slam', 'burst', yellow, red, { turn: -16, tilt: 8, lean: -10 }),
  kaboom: en('KABOOM!', 'huge explosion', 'pop', 'cloud', red, yellow, { turn: -32, bend: 22 }),
  snap: en('SNAP!', 'sharp break', 'stretch', 'crack', green, yellow, { turn: 18, tilt: -5 }),
  clang: en('CLANG!', 'metal strike', 'shake', 'ring', steel, blue, { turn: -22, tilt: 6 }),
  smash: en('SMASH!', 'shattering blow', 'slam', 'crack', green, purple, { turn: 26, tilt: -6, lean: 12 }),
  blast: en('BLAST!', 'blast wave', 'pop', 'cloud', orange, yellow, { turn: -24, tilt: 4 }),
  swoosh: en('SWOOSH!', 'fast swing', 'zip', 'speed', pink, cyan, { turn: -26, skew: 22, bend: -14 }),
  crack: en('CRACK!', 'splitting crack', 'shake', 'crack', yellow, orange, { turn: 20, tilt: 7 }),
  slash: en('SLASH!', 'blade cut', 'slash', 'slash', red, steel, { turn: -24, tilt: -10, skew: 14 }),
  wham: en('WHAM!', 'heavy blow', 'slam', 'focus', pink, yellow, { turn: 24, tilt: 6 }),
  zoom: en('ZOOM!', 'top speed', 'zip', 'speed', yellow, blue, { turn: -34, skew: 26 }),
  bang: en('BANG!', 'gunshot', 'pop', 'burst', yellow, pink, { turn: -20, tilt: -7 }),
  splat: en('SPLAT!', 'wet splatter', 'slam', 'splat', yellow, green, { turn: 16, tilt: -4, bend: -12 }),
  thud: en('THUD!', 'heavy landing', 'slam', 'ring', orange, purple, { turn: -14, lean: 18 }),
  bonk: en('BONK!', 'bump on the head', 'stretch', 'sparkle', pink, yellow, { turn: 18, tilt: 9 }),
  zing: en('ZING!', 'ricochet', 'zap', 'sparkle', yellow, purple, { turn: -22, skew: 16 }),
  kapow: en('KAPOW!', 'knockout punch', 'spin', 'burst', yellow, red, { turn: 28, tilt: -9, bend: 14 }),
  pop: en('POP!', 'bubble pop', 'pop', 'burst', pink, cyan, { turn: -12, tilt: 8 }),
  bzzt: en('BZZT!', 'electric buzz', 'zap', 'bolt', lime, purple, { turn: 22, tilt: -4 }),
  vroom: en('VROOM!', 'engine roar', 'zip', 'speed', red, yellow, { turn: -30, skew: 20 }),
  splash: en('SPLASH!', 'water splash', 'pop', 'splat', paper, blue, { turn: -18, bend: 16 }),
  crunch: en('CRUNCH!', 'crushing bite', 'shake', 'crack', orange, green, { turn: 24, tilt: -5 }),
  ding: en('DING!', 'bell chime', 'twinkle', 'ring', yellow, cyan, { turn: -16, tilt: -6 }),
  thwip: en('THWIP!', 'web line', 'zip', 'speed', paper, red, { turn: -26, skew: 18, tilt: -6 }),
  rumble: en('RUMBLE', 'low rumble', 'rumble', 'rumble', purple, orange, { turn: -20, bend: -10 }),
  boing: en('BOING!', 'spring bounce', 'stretch', 'ring', green, pink, { turn: 16, bend: 20 }),
  krakoom: en('KRAKOOM!', 'thunderclap', 'zap', 'bolt', yellow, cyan, { turn: -30, tilt: 5, lean: -8 }),
  fwoosh: en('FWOOSH!', 'burst of flame', 'zip', 'cloud', orange, red, { turn: -28, skew: 18, bend: 12 }),
  don: ja('ドン', 'dramatic impact', 'slam', 'focus', red, yellow, { turn: -14, tilt: -6 }),
  gogogo: ja('ゴゴゴ', 'menacing rumble', 'rumble', 'rumble', purple, pink, { turn: -18, tilt: 6, lean: 14 }),
  ban: ja('バン', 'bang', 'pop', 'burst', yellow, red, { turn: 18, tilt: 7 }),
  zudon: ja('ズドン', 'heavy thud', 'slam', 'focus', orange, purple, { turn: -24, lean: 12 }),
  za: ja('ザッ', 'quick step', 'zip', 'speed', cyan, blue, { turn: -22, skew: 20 }),
  shu: ja('シュッ', 'swift swish', 'zip', 'speed', green, yellow, { turn: -26, skew: 22 }),
  dokaan: ja('ドカーン', 'explosion', 'pop', 'cloud', yellow, red, { turn: -30, bend: 18 }),
  pachipachi: ja('パチパチ', 'crackling sparks', 'zap', 'bolt', yellow, purple, { turn: 18, tilt: -5 }),
  kirakira: ja('キラキラ', 'sparkle', 'twinkle', 'sparkle', pink, cyan, { turn: -18, bend: 14 }),
  zuba: ja('ズバッ', 'sharp slash', 'slash', 'slash', red, steel, { turn: -20, tilt: -9, skew: 12 }),
  dododo: ja('ドドド', 'pounding charge', 'rumble', 'rumble', orange, red, { turn: 24, tilt: -7, lean: -10 }),
  baki: ja('バキッ', 'snapping hit', 'shake', 'crack', cyan, orange, { turn: 22, tilt: 6 }),
  gashaan: ja('ガシャーン', 'shattering crash', 'shake', 'crack', yellow, blue, { turn: -28, tilt: 4 }),
  pika: ja('ピカッ', 'bright flash', 'zap', 'sparkle', yellow, cyan, { turn: 16, tilt: -6 }),
  gorogoro: ja('ゴロゴロ', 'rolling thunder', 'rumble', 'bolt', purple, yellow, { turn: -18, bend: -12 }),
  biribiri: ja('ビリビリ', 'electric shock', 'zap', 'bolt', cyan, yellow, { turn: 20, tilt: -4 }),
  hyun: ja('ヒュン', 'whizzing past', 'zip', 'speed', blue, pink, { turn: -30, skew: 22 }),
  doon: ja('ドーン', 'boom', 'pop', 'burst', red, yellow, { turn: -22, tilt: -5 }),
  gan: ja('ガン', 'clang', 'shake', 'ring', orange, blue, { turn: 16, tilt: 8 }),
  buun: ja('ブーン', 'buzzing whirl', 'spin', 'speed', green, pink, { turn: -24, skew: 14 }),
  jakiin: ja('ジャキーン', 'blade drawn', 'slash', 'slash', cyan, steel, { turn: -26, tilt: -6, skew: 10 }),
  bashi: ja('バシッ', 'smack', 'slam', 'focus', pink, yellow, { turn: 20, tilt: 7 }),
  dokidoki: ja('ドキドキ', 'pounding heart', 'stretch', 'ring', red, pink, { turn: -16, bend: 12 }),
  zusha: ja('ズシャッ', 'skidding stop', 'zip', 'speed', orange, cyan, { turn: -24, skew: 18, tilt: 4 }),
}

export type WordId = keyof typeof defs
export const words: readonly Word[] = Object.entries(defs).map(([id, def]) => ({ ...def, id: id as WordId }))
const byId = new Map(words.map((w) => [w.id, w]))
export const getWord = (id: WordId): Word => byId.get(id)!
