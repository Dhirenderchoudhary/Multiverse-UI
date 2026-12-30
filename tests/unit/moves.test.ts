import { expect, test } from 'vitest'
import { moves } from '../../packages/ui/src/moves'
import { themes } from '../../packages/ui/src/themes'
import type { Power } from '../../packages/ui/src/types'

test('every power has its own move, and its blow lands quickly', () => {
  const shapes = new Set<string>()
  for (const power of Object.keys(themes) as Power[]) {
    const move = moves[power]
    expect(move, power).toBeDefined()
    const { hit, poses } = move({ w: 150, h: 60, seed: 1 })
    expect(hit, power).toBeLessThanOrEqual(260)
    expect(poses.length, power).toBeGreaterThan(1)
    poses.forEach((p, i) => i && expect(p.at, power).toBeGreaterThanOrEqual(poses[i - 1].at))
    shapes.add(JSON.stringify(poses))
  }
  expect(shapes.size).toBe(Object.keys(themes).length)
})
