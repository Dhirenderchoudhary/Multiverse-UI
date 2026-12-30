export function spring(x: number, velocity: number, stiffness: number, damping: number, dt: number) {
  const steps = Math.max(1, Math.ceil(dt * 120))
  const h = dt / steps
  for (let i = 0; i < steps; i++) {
    velocity -= (stiffness * x + damping * velocity) * h
    x += velocity * h
  }
  return { x, velocity }
}
export function move(
  body: { x: number; y: number; vx: number; vy: number },
  dt: number,
  gravity: number,
  drag: number,
  floor: number,
) {
  const friction = Math.exp(-drag * dt)
  body.vx *= friction
  body.vy = body.vy * friction + gravity * dt
  body.x += body.vx * dt
  body.y += body.vy * dt
  if (body.y > floor && body.vy > 0) {
    body.y = floor
    body.vy *= -0.45
    body.vx *= 0.78
  }
}
export type Joint = { x: number; y: number; vx: number; vy: number }

export function follow(points: Joint[], x: number, y: number, dt: number, gravity: number) {
  const steps = Math.max(1, Math.ceil(dt * 120))
  const h = dt / steps
  for (let step = 0; step < steps; step++) {
    let px = x,
      py = y
    for (const joint of points) {
      joint.vx += ((px - joint.x) * 3350 - joint.vx * 90) * h
      joint.vy += ((py - joint.y) * 3350 + gravity - joint.vy * 90) * h
      joint.x += joint.vx * h
      joint.y += joint.vy * h
      px = joint.x
      py = joint.y
    }
  }
}
