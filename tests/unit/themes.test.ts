import { expect, it } from 'vitest'
import { collections, resolve, themes } from '../../packages/ui/src/themes'
it('assigns each power a distinct motion profile and a single universe', () => {
  const powers = Object.values(collections).flat()
  expect(new Set(powers).size).toBe(29)
  expect(powers.slice().sort()).toEqual(Object.keys(themes).sort())
  expect(new Set(powers.map((p) => [themes[p].stiffness, themes[p].damping].join())).size).toBe(29)
  expect(resolve({ power: 'chakra' }).universe).toBe('anime')
  expect(resolve({ universe: 'dc' }).power).toBe('dark-vigilante')
  expect(resolve({ particles: 0 }).particles).toBe(0)
})
