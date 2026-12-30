import { expect, it } from 'vitest'
import { spring, move, follow } from '../../packages/ui/src/physics'
it('overshoots and settles at low and high frame rates', () => {
  for (const hz of [24, 60, 120]) {
    let s = { x: 1, velocity: 0 },
      low = 1
    for (let i = 0; i < hz * 2; i++) {
      s = spring(s.x, s.velocity, 280, 16, 1 / hz)
      low = Math.min(low, s.x)
    }
    expect(low).toBeLessThan(0)
    expect(Math.abs(s.x)).toBeLessThan(0.001)
  }
})
it('bounces on contact and loses momentum', () => {
  const p = { x: 0, y: 0, vx: 20, vy: 100 }
  move(p, 0.1, 400, 0.8, 10)
  expect(p.y).toBe(10)
  expect(p.vy).toBeLessThan(0)
  expect(p.vx).toBeLessThan(20)
})
it('drags the end of a ribbon behind the pointer and settles after release', () => {
  for (const hz of [25, 60, 120]) {
    const points = Array.from({ length: 9 }, () => ({ x: 0, y: 0, vx: 0, vy: 0 }))
    follow(points, 100, 20, 1 / hz, 0)
    expect(points[0].x).toBeGreaterThan(points[8].x)
    for (let i = 0; i < hz; i++) follow(points, 100, 20, 1 / hz, 0)
    expect(points[8].x).toBeCloseTo(100, 1)
    expect(points[8].y).toBeCloseTo(20, 1)
  }
})
