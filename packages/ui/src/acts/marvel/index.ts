import type { PowerOf } from '../../powers'
import type { Act } from '../stage'
import { arcReactor } from './arc-reactor'
import { thunderGod } from './thunder-god'
import { cosmicInfinity } from './cosmic-infinity'
import { webSlinger } from './web-slinger'
import { mysticPortal } from './mystic-portal'
import { gammaRage } from './gamma-rage'
import { vibranium } from './vibranium'
import { chaosMagic } from './chaos-magic'
import { symbiote } from './symbiote'
import { starShield } from './star-shield'
import { adamantiumClaws } from './adamantium-claws'
import { quantumShrink } from './quantum-shrink'
import { hellfireRider } from './hellfire-rider'

export const marvel: Record<PowerOf<'marvel'>, Act> = {
  'arc-reactor': arcReactor,
  'thunder-god': thunderGod,
  'cosmic-infinity': cosmicInfinity,
  'web-slinger': webSlinger,
  'mystic-portal': mysticPortal,
  'gamma-rage': gammaRage,
  vibranium: vibranium,
  'chaos-magic': chaosMagic,
  symbiote: symbiote,
  'star-shield': starShield,
  'adamantium-claws': adamantiumClaws,
  'quantum-shrink': quantumShrink,
  'hellfire-rider': hellfireRider,
}
