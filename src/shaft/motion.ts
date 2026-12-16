import { parkedCart, rollCart } from './treeCart.ts'
import { yardTree } from './repairYard.ts'
import { checkpoints, clamp, courtyardWalls, depthAt, end, heading, lift, liftPose, routeAt } from './route.ts'
import { jumpLimit } from './home.ts'
import { deckHeight, homeX, homeZ, islandRadius, starterFloor, starterHeight } from './starter.ts'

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
    x: checkpoint === 0 ? homeX : x, y:checkpoint===0 ? deckHeight : y, z: checkpoint === 0 ? homeZ : -s, vx: 0, vy: 0, vz: 0, grounded: true,
    cart: parkedCart(), grace: .09, travel: 0, checkpoint, falling: false, boost: 0,
    liftProgress: s < lift.center ? 0 : 1,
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
  // Запускаем только с пола платформы, в том числе после прыжка с разбега.
  if (p.liftProgress < 1 && -p.z >= lift.center && p.grounded) {
    const progress = p.liftProgress + dt / lift.seconds
    p.liftProgress = progress >= 1 - 1e-9 ? 1 : progress
    p.y = liftPose(p.liftProgress).y
    p.vx = p.vy = p.vz = 0
    input.jump = false
    if (p.liftProgress === 1) p.checkpoint = 1
    return false
  }

  const { side, forward, yaw } = input
  const wet = depthAt(-p.z, p.y + 1.7, p.x) > 0
  const speed = (p.cart.held ? 1.86 : input.run ? 8.6 : 4.8) * (wet ? .72 : 1) / Math.max(1, Math.hypot(side, forward))
  const response = 1 - Math.exp(-(p.grounded ? 18 : 5) * dt)
  const sin = Math.sin(yaw), cos = Math.cos(yaw)
  p.vx += ((side * cos - forward * sin) * speed - p.vx) * response
  p.vz += ((-side * sin - forward * cos) * speed - p.vz) * response

  if(p.cart.held){
    input.jump=false
    rollCart(p,dt)
    return false
  }
  if (input.jump && p.grace > 0) {
    p.vy = wet ? 5.2 : 7.6
    p.grace = 0
    p.grounded = false
  }
  input.jump = false
  const before = routeAt(-p.z, p.liftProgress)
  const prevX = p.x, prevZ = p.z
  const downstairs = p.liftProgress === 1
  const minS = downstairs ? lift.entry + .35 : -islandRadius
  const maxS = downstairs ? end + 7 : lift.exit - .65
  let s = clamp(-p.z - p.vz * dt, minS, maxS)
  let next = routeAt(s, p.liftProgress)
  let x = p.x + p.vx * dt
  const atStart = !downstairs && Math.min(-p.z, s) < lift.entry
  if (atStart) {
    // Keep side routes on the deck; only the centre throat connects to the lift.
    if (!starterFloor(x, -s)) {
      if (starterFloor(p.x, -s)) x = p.x
      else if (starterFloor(x, p.z)) s = -p.z
      else { x = p.x; s = -p.z }
      next = routeAt(s, p.liftProgress)
    }
    for(let i=0;i<=courtyardWalls.length;i++){
      const [cx,cz,w,d,angle=0]=courtyardWalls[i] ??
        [p.cart.x,p.cart.z,yardTree.width,yardTree.depth,p.cart.yaw]
      // Проверка в осях предмета позволяет скользить вдоль косой стены.
      const cos = Math.cos(angle), sin = Math.sin(angle)
      const u = (x-cx)*cos + (s+cz)*sin
      const v = (x-cx)*sin - (s+cz)*cos
      if (Math.abs(u) >= w/2+.22 || Math.abs(v) >= d/2+.22) continue
      const du = (p.x-x)*cos - (p.z+s)*sin
      const dv = (p.x-x)*sin + (p.z+s)*cos
      if (Math.abs(u+du) >= w/2+.22) {
        x += du*cos
        s += du*sin
      } else {
        x += dv*sin
        s -= dv*cos
      }
      next = routeAt(s,p.liftProgress)
    }
  }

  // Водосброс подхватывает только после порога.
  if (!p.falling && (before.span.border === 'drop' || next.span.border === 'drop')) {
    if (before.span.border !== 'drop' && s < -p.z) {
      s = before.span.s
      next = routeAt(s)
    } else {
      const flow = before.span.border === 'drop' ? before.span : next.span
      if (before.span !== flow) p.boost = Math.max(0, p.y - before.y)
      s = Math.min(flow.to, Math.max(-p.z, flow.s) + dt * (flow.to - flow.s) / 1.8)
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
  const solid = next.span.border === 'wall' || next.span.border === 'lift' ||
    (next.span.border === 'rail' && inside && p.y < next.y + 1.03)
  if (solid && !p.falling && (!atStart || s >= lift.entry)) {
    const margin = next.span.border === 'lift' ? .5 : .25
    x = next.x + clamp(dx, margin - half, half - margin)
  }
  p.x = x
  p.z = -s
  p.vy -= (wet ? 7 : 21) * dt
  p.y += p.vy * dt
  const floor = atStart && s < lift.entry ? starterHeight(x,p.z) : next.y
  const limit = atStart ? deckHeight + jumpLimit(x - homeX, p.z) : Infinity
  if (p.y > limit) {
    p.y = limit
    p.vy = Math.min(0, p.vy)
  }
  if (p.y < floor - .35) p.falling = true
  const onFloor = !p.falling && (atStart && s < lift.entry ? starterFloor(x, p.z) : Math.abs(x - next.x) <= half)
  p.grounded = onFloor && (p.grounded || (p.vy <= 0 && p.y <= floor))
  if (p.grounded) {
    p.y = floor
    p.vy = 0
    p.grace = .09
    p.travel += Math.hypot(p.x - prevX, p.z - prevZ)
    p.checkpoint = downstairs ? Math.max(1, checkpoints.findLastIndex(mark => s >= mark)) : 0
  } else p.grace -= dt

  if (p.y < floor - 8) {
    reset(p, input)
    return true
  }
  return false
}
