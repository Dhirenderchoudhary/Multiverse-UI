import { expect, it } from 'vitest'
import { collections, resolve, themes } from '../../packages/ui/src/themes'
it('assigns each power a distinct motion profile and a single universe', () => {
  const powers = Object.values(collections).flat()
  expect(new Set(powers).size).toBe(powers.length)
  expect(powers.slice().sort()).toEqual(Object.keys(themes).sort())
  expect(new Set(powers.map((p) => [themes[p].stiffness, themes[p].damping].join())).size).toBe(powers.length)
  expect(resolve({ power: 'chakra' }).universe).toBe('anime')
  expect(resolve({ universe: 'dc' }).power).toBe('dark-vigilante')
  expect(resolve({ particles: 0 }).particles).toBe(0)
})
it('gives each universe its own corners and turns sound words on by default', () => {
  const corners = (['marvel', 'dc', 'anime'] as const).map((universe) => resolve({ universe }).rounding)
  expect(new Set(corners).size).toBe(3)
  expect(resolve({ universe: 'dc', rounding: 12 }).rounding).toBe(12)
  expect(resolve({}).lettering).toBe(true)
  expect(resolve({ lettering: false }).lettering).toBe(false)
})
