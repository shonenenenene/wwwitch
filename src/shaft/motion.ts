import { decks, fences, start, stations, surfaces } from './route.ts'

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
  return {
    x: start.x, y: 0, z: checkpoint ? decks[checkpoint].z + 2.4 : start.z,
    vx: 0, vy: 0, vz: 0, grounded: true, grace: 0.09, travel: 0, checkpoint,
  }
}

export type Player = ReturnType<typeof spawn>

export function nearby({ x, y, z }: Player) {
  return y < -0.3 ? -1 : stations.findIndex(s => Math.hypot(s.x - x, s.z - z) < 3.9)
}

function blocked(x: number, y: number, z: number) {
  if (y < 1.05 && fences.some(f =>
    Math.abs(f.x - x) < 0.27 && Math.abs(f.z - z) < f.d / 2 + 0.1
  )) return true
  return stations.some(s => Math.abs(x - s.x) < 0.81 && Math.abs(z - s.z) < 0.65)
}

// Малые шаги симуляции сохраняют коллизии и высоту прыжка на разных FPS.
export function step(p: Player, input: Input, dt: number) {
  const { side, forward, yaw } = input
  const speed = (input.run ? 8.6 : 4.8) / Math.max(1, Math.hypot(side, forward))
  const response = 1 - Math.exp(-(p.grounded ? 18 : 5) * dt)
  const sin = Math.sin(yaw), cos = Math.cos(yaw)
  p.vx += ((side * cos - forward * sin) * speed - p.vx) * response
  p.vz += ((-side * sin - forward * cos) * speed - p.vz) * response

  if (input.jump && p.grace > 0) {
    p.vy = 7.6
    p.grace = 0
    p.grounded = false
  }
  input.jump = false
  const x = p.x + p.vx * dt, z = p.z + p.vz * dt
  if (!blocked(x, p.y, p.z)) p.x = x
  else p.vx = 0
  if (!blocked(p.x, p.y, z)) p.z = z
  else p.vz = 0

  const wasAbove = p.y >= 0
  p.vy -= 21 * dt
  p.y += p.vy * dt
  p.grounded = wasAbove && p.y <= 0 && surfaces.some(s =>
    Math.abs(p.x - s.x) <= s.w / 2 + 0.08 && Math.abs(p.z - s.z) <= s.d / 2 + 0.08,
  )
  if (p.grounded) {
    p.y = p.vy = 0
    p.grace = 0.09
    p.travel += Math.hypot(p.vx, p.vz) * dt
    const index = nearby(p)
    if (index >= 0) p.checkpoint = index + 1
  } else p.grace -= dt

  if (p.y < -8) {
    Object.assign(p, spawn(p.checkpoint))
    input.yaw = input.pitch = 0
    return true
  }
  return false
}
