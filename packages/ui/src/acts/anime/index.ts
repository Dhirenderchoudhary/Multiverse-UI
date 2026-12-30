import type { PowerOf } from '../../powers'
import type { Act } from '../stage'
import { chakra } from './chakra'
import { dragonBall } from './dragon-ball'
import { demonSlayer } from './demon-slayer'
import { jujutsuKaisen } from './jujutsu-kaisen'
import { onePiece } from './one-piece'
import { attackOnTitan } from './attack-on-titan'
import { bleach } from './bleach'
import { soloLeveling } from './solo-leveling'
import { myHeroAcademia } from './my-hero-academia'
import { chainsawMan } from './chainsaw-man'
import { hunterXHunter } from './hunter-x-hunter'
import { classicAnime } from './classic-anime'
import { onePunchMan } from './one-punch-man'
import { jojo } from './jojo'
import { fullmetalAlchemist } from './fullmetal-alchemist'
import { sailorMoon } from './sailor-moon'

export const anime: Record<PowerOf<'anime'>, Act> = {
  chakra: chakra,
  'dragon-ball': dragonBall,
  'demon-slayer': demonSlayer,
  'jujutsu-kaisen': jujutsuKaisen,
  'one-piece': onePiece,
  'attack-on-titan': attackOnTitan,
  bleach: bleach,
  'solo-leveling': soloLeveling,
  'my-hero-academia': myHeroAcademia,
  'chainsaw-man': chainsawMan,
  'hunter-x-hunter': hunterXHunter,
  'classic-anime': classicAnime,
  'one-punch-man': onePunchMan,
  jojo: jojo,
  'fullmetal-alchemist': fullmetalAlchemist,
  'sailor-moon': sailorMoon,
}
