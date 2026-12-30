import { anime } from './anime'
import { dc } from './dc'
import { marvel } from './marvel'
import type { Entry } from './spec'
export { anime, dc, marvel }

const universes = { marvel, dc, anime }
export type PowerOf<U extends keyof typeof universes> = (typeof universes)[U][number]['id']
type Id = PowerOf<keyof typeof universes>

/** Every power's settings, by ID. */
export const specs = Object.fromEntries([...marvel, ...dc, ...anime].map((p) => [p.id, p])) as Record<
  Id,
  Entry<Id>
>
