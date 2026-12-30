import type { PowerOf } from '../../powers'
import type { Act } from '../stage'
import { darkVigilante } from './dark-vigilante'
import { speedForce } from './speed-force'
import { emeraldConstructs } from './emerald-constructs'
import { solarStrength } from './solar-strength'
import { amazonWarrior } from './amazon-warrior'
import { oceanKing } from './ocean-king'
import { chaosCarnival } from './chaos-carnival'
import { cosmicTyrant } from './cosmic-tyrant'
import { absoluteZero } from './absolute-zero'
import { poisonGarden } from './poison-garden'
import { emeraldArcher } from './emerald-archer'
import { fearToxin } from './fear-toxin'

export const dc: Record<PowerOf<'dc'>, Act> = {
  'dark-vigilante': darkVigilante,
  'speed-force': speedForce,
  'emerald-constructs': emeraldConstructs,
  'solar-strength': solarStrength,
  'amazon-warrior': amazonWarrior,
  'ocean-king': oceanKing,
  'chaos-carnival': chaosCarnival,
  'cosmic-tyrant': cosmicTyrant,
  'absolute-zero': absoluteZero,
  'poison-garden': poisonGarden,
  'emerald-archer': emeraldArcher,
  'fear-toxin': fearToxin,
}
