import { checkpoints, clamp, courtyardWalls, depthAt, end, heading, routeAt } from './route.ts'

export type Input = {
  forward: number
  side: number
  run: boolean
  jump: boolean
  yaw: number
  pitch: number
}

export function neutral(): Input {
  return { forward: 0, side: 0, run: false, jump: false, yaw: 0, pitch: 0 }
}

export function spawn(checkpoint = 0) {
  const s = checkpoints[checkpoint]
  const { x, y } = routeAt(s)
  return {
    x, y, z: -s, vx: 0, vy: 0, vz: 0, grounded: true,
    grace: .09, travel: 0, checkpoint, falling: false, boost: 0,
  }
}

export type Player = ReturnType<typeof spawn>

export function reset(p: Player, input: Input, checkpoint = p.checkpoint) {
  Object.assign(p, spawn(checkpoint))
  input.yaw = heading(-p.z)
  input.pitch = 0
  input.jump = false
}

export function step(p: Player, input: Input, dt: number) {
  const { side, forward, yaw } = input
  const wet = depthAt(-p.z, p.y + 1.7, p.x) > 0
  const speed = (input.run ? 8.6 : 4.8) * (wet ? .72 : 1) / Math.max(1, Math.hypot(side, forward))
  const response = 1 - Math.exp(-(p.grounded ? 18 : 5) * dt)
  const sin = Math.sin(yaw), cos = Math.cos(yaw)
  p.vx += ((side * cos - forward * sin) * speed - p.vx) * response
  p.vz += ((-side * sin - forward * cos) * speed - p.vz) * response

  if (input.jump && p.grace > 0) {
    p.vy = wet ? 5.2 : 7.6
    p.grace = 0
    p.grounded = false
  }
  input.jump = false
  const before = routeAt(-p.z)
  const prevX = p.x, prevZ = p.z
  let s = clamp(-p.z - p.vz * dt, -8.5, end + 7)
  let next = routeAt(s)
  let x = p.x + p.vx * dt
  if (s < 14) {
    for (const [cx, cz, w, d] of courtyardWalls) {
      if (Math.abs(x - cx) >= w / 2 + .22 || Math.abs(-s - cz) >= d / 2 + .22) continue
      if (Math.abs(p.x - cx) >= w / 2 + .22) x = p.x
      else {
        s = -p.z
        next = before
      }
    }
  }

  // Прыжок из двора и водосброс имеют направленное течение только после порога.
  if (!p.falling && (before.span.border === 'drop' || next.span.border === 'drop')) {
    if (before.span.border !== 'drop' && s < -p.z) {
      s = before.span.s
      next = routeAt(s)
    } else {
      const flow = before.span.border === 'drop' ? before.span : next.span
      if (before.span !== flow) p.boost = Math.max(0, p.y - before.y)
      s = Math.min(flow.to, Math.max(-p.z, flow.s) + dt * (flow.to - flow.s) / (flow.s < 100 ? 1.25 : 1.8))
      next = routeAt(s)
      p.boost = Math.max(0, p.boost - dt * 2)
      p.y = next.y + p.boost
      p.z = -s
      p.x += (next.x - p.x) * dt * 2.4
      p.vx = p.vy = p.vz = p.grace = 0
      p.grounded = s === flow.to
      return false
    }
  }

  const dx = x - next.x, half = next.width / 2
  const inside = Math.abs(p.x - before.x) <= before.width / 2
  const solid = next.span.border === 'wall' || (next.span.border === 'rail' && inside && p.y < next.y + 1.03)
  if (solid && !p.falling) x = next.x + clamp(dx, .25 - half, half - .25)
  p.x = x
  p.z = -s
  p.vy -= (wet ? 7 : 21) * dt
  p.y += p.vy * dt
  if (p.y < next.y - .35) p.falling = true
  const onFloor = !p.falling && Math.abs(x - next.x) <= half
  p.grounded = onFloor && (p.grounded || (p.vy <= 0 && p.y <= next.y))
  if (p.grounded) {
    p.y = next.y
    p.vy = 0
    p.grace = .09
    p.travel += Math.hypot(p.x - prevX, p.z - prevZ)
    p.checkpoint = checkpoints.findLastIndex(mark => s >= mark)
    if (p.checkpoint < 0) p.checkpoint = 0
  } else p.grace -= dt

  if (p.y < next.y - 8) {
    reset(p, input)
    return true
  }
  return false
}
