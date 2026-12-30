import { expect, it } from 'vitest'
import { collections, resolve } from '../../packages/ui/src/themes'
import { marvel } from '../../packages/ui/src/render/marvel'
import { dc } from '../../packages/ui/src/render/dc'
import { anime } from '../../packages/ui/src/render/anime'
import { emit } from '../../packages/ui/src/effects'
it('maps every power to a distinct renderer', () => {
  const groups = { marvel, dc, anime }
  for (const u of Object.keys(groups) as (keyof typeof groups)[]) {
    expect(Object.keys(groups[u]).sort()).toEqual([...collections[u]].sort())
    expect(new Set(Object.values(groups[u])).size).toEqual(collections[u].length)
  }
})
it('can be imported and called in a server module without a DOM', () => {
  expect(() => emit({ x: 10, y: 30 }, resolve({ power: 'symbiote' }))).not.toThrow()
})
