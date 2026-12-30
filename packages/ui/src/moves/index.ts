import type { Move } from './engine'
import { marvel } from './marvel'
import { dc } from './dc'
import { anime } from './anime'
export { playMove, stopMove } from './engine'

/** How a control itself moves when each power hits it. */
export const moves: Record<string, Move | undefined> = { ...marvel, ...dc, ...anime }
