import { propel, swimmingAt } from './swim.ts'
import { parkedCart, rollCart } from './treeCart.ts'
import { yardTree } from './repairYard.ts'
import { checkpoints, clamp, courtyardWalls, depthAt, end, finalLantern, heading, lift, liftPose, routeAt, smooth, streamStart } from './route.ts'
import { kitTable, landingEnd } from './liftLanding.ts'
import { jumpLimit } from './home.ts'
import { serviceFloorHeight, serviceMaxZ, slideOnFlight } from './serviceWalk.ts'
import { carriesBlower, createBroom } from './yardSweeping.ts'
import { deckHeight, homeX, homeZ, islandRadius, starterFloor, starterHeight } from './starter.ts'

export type Input = {
  forward: number
  side: number
  run: boolean
  jump: boolean
  vertical?: number
  waterBoost?: boolean
  liftPanel?: boolean
  gridPowered?: boolean
  yaw: number
  pitch: number
}

export function neutral(): Input {
  return { forward: 0, side: 0, run: false, jump: false, vertical: 0, yaw: 0, pitch: 0 }
}

const boardingSeconds = 4
const hasStartFloor=(x:number,z:number)=> starterFloor(x,z) || serviceFloorHeight(x,z)!==null

export function spawn(checkpoint = 0) {
  const s = checkpoints[checkpoint]
  const { x, y } = routeAt(s)
  return {
    x: checkpoint === 0 ? homeX : x, y:checkpoint===0 ? deckHeight : y, z: checkpoint === 0 ? homeZ : -s, vx: 0, vy: 0, vz: 0, grounded: !swimmingAt(s),
    cart: parkedCart(), broom:createBroom(), serviceLamp:false, grace: .09, travel: 0, checkpoint, falling: false, boost: 0,
    liftProgress: s < lift.center ? 0 : 1,
    liftWait: boardingSeconds, liftFloor: null as 0 | 1 | null,
  }
}

export type Player = ReturnType<typeof spawn>

export function reset(p: Player, input: Input, checkpoint = p.checkpoint) {
  const blower=checkpoint>0 && (carriesBlower(p.broom)||p.broom.inShaft) ? p.broom : null
  Object.assign(p, spawn(checkpoint))
  if(blower){
    p.broom=blower
    blower.blowing=false;blower.charge=0;blower.airJet=null
  }
  input.yaw = heading(-p.z)
  input.pitch = 0
  input.jump = false
  input.vertical = 0
}

// 00 оставляет вход открытым, −01 запускает поездку. При выходе с площадки
// выбор сбрасывается. После начала движения менять назначение нельзя.
export function liftPanel(p:Player,powered=true): number | 'hold' | 'offline' | null {
  if ((p.broom.held && !carriesBlower(p.broom)) || p.liftProgress || !p.grounded || -p.z<lift.center || p.liftFloor===1) return null
  if (!powered) return 'offline'
  return p.liftFloor===0 ? 'hold' : Math.ceil(p.liftWait)
}

export function selectLiftFloor(p:Player, floor:0|1, powered=true) {
  if (powered && liftPanel(p)!==null) p.liftFloor=floor
}

export function step(p: Player, input: Input, dt: number, walkLimit = Infinity) {
  if(swimmingAt(-p.z) && !p.falling){
    propel(p,input,dt)
    return false
  }

  // Без ручного пульта (автоматический проезд) посадка остаётся мгновенной.
  const powered = input.gridPowered!==false
  const boarding = powered && input.liftPanel && liftPanel(p)!==null
  if (boarding && p.liftFloor===null) p.liftWait=Math.max(0,p.liftWait-dt)
  const waiting = boarding && p.liftWait>1e-8
  if (powered && (!p.broom.held || carriesBlower(p.broom)) && !waiting && p.liftProgress < 1 && -p.z >= lift.center && p.grounded) {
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
  // Плавно набираем темп на длинных пролётах за первой площадкой.
  // Встреча с тенью и подход к кромке остаются с обычным управлением.
  const pace = 1 + .08 * smooth(140,160,-p.z) * (1-smooth(streamStart,streamStart+20,-p.z))
  const speed = pace * (p.cart.held ? 1.86 : input.run ? 8.6 : 4.8) * (wet ? .72 : 1) / Math.max(1, Math.hypot(side, forward))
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
  const minS = downstairs ? lift.entry + .56 : -Math.max(islandRadius,serviceMaxZ)
  const maxS = downstairs ? Math.min(end + 7, walkLimit) : input.liftPanel ? lift.center : lift.exit - .65
  let s = clamp(-p.z - p.vz * dt, minS, maxS)
  let next = routeAt(s, p.liftProgress)
  let x = p.x + p.vx * dt
  const atStart = !downstairs && Math.min(-p.z, s) < lift.entry
  if (atStart) {
    // Keep side routes on the deck; only the centre throat connects to the lift.
    const alongRail=slideOnFlight(prevX,prevZ,x,-s)
    if(alongRail){x=alongRail[0];s=-alongRail[1];next=routeAt(s,p.liftProgress)}
    if (!hasStartFloor(x, -s)) {
      if (hasStartFloor(p.x, -s)) x = p.x
      else if (hasStartFloor(x, p.z)) s = -p.z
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

  // Под столом лежит инвентарь, за ним щит. Упираемся во всю секцию
  // до правой стены, а при движении по диагонали скользим вдоль кромки.
  if (downstairs && Math.abs(s - kitTable.s) < kitTable.depth / 2 + .22 && x > kitTable.left - .22) {
    if (p.x <= kitTable.left - .22) x = kitTable.left - .22
    else {
      s = kitTable.s + Math.sign(-prevZ - kitTable.s) * (kitTable.depth / 2 + .22)
      next = routeAt(s, p.liftProgress)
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
      p.grounded = false
      return false
    }
  }

  // С нижних ступеней можно вернуться в приёмный бассейн.
  if (!p.falling && swimmingAt(s)) {
    propel(p,input,dt)
    return false
  }

  const dx = x - next.x, half = next.width / 2
  const inside = Math.abs(p.x - before.x) <= before.width / 2
  // Закрытый тамбур стоит над прежними перилами: прыжок не отменяет коллизию стен.
  const inLobby = downstairs && s <= landingEnd + .12
  const solid = inLobby || next.span.border === 'wall' || next.span.border === 'lift' ||
    (next.span.border === 'rail' && inside && p.y < next.y + 1.03)
  if (solid && !p.falling && (!atStart || s >= lift.entry)) {
    const margin = inLobby || next.span.border === 'lift' ? .5 : .25
    x = next.x + clamp(dx, margin - half, half - margin)
  }
  // The centered lantern is a small obstacle, not a gate across the terrace.
  const lanternZ=-s-finalLantern.z
  if (downstairs && Math.abs(lanternZ)<.57 && p.y<finalLantern.y+1.9) {
    const lanternX=x-finalLantern.x, distance=Math.hypot(lanternX,lanternZ)
    if (distance<.57) {
      x=finalLantern.x+(distance>1e-6 ? lanternX*.57/distance : 0)
      s=-finalLantern.z-(distance>1e-6 ? lanternZ*.57/distance : .57)
      next=routeAt(s,p.liftProgress)
    }
  }
  p.x = x
  p.z = -s
  if (!downstairs && s<lift.center) {
    p.liftWait=boardingSeconds
    if (s<=lift.entry) p.liftFloor=null
  }
  const previousFeet=p.y
  p.vy -= (wet ? 7 : 21) * dt
  p.y += p.vy * dt
  const starter=atStart && s<lift.entry
  const serviceFloor=starter ? serviceFloorHeight(x,p.z) : null
  const floor=serviceFloor ?? (starter ? starterHeight(x,p.z) : next.y)
  const limit = atStart ? deckHeight + jumpLimit(x - homeX, p.z) : Infinity
  if (p.y > limit) {
    p.y = limit
    p.vy = Math.min(0, p.vy)
  }
  // Swept feet vs. moving contact height: on a steep uphill sprint the floor
  // catches a jump before its vertical velocity turns negative. Do not recover
  // actors who were already below the ramp or falling off another surface.
  const priorFloor=!p.grounded && !p.falling && serviceFloor!==null && p.y<=floor
    ? serviceFloorHeight(prevX,prevZ) : null
  const caughtByFlight=priorFloor!==null && floor>priorFloor && previousFeet>=priorFloor-1e-7
  if (!caughtByFlight && p.y < floor - .35) p.falling = true
  const onFloor = !p.falling && (atStart && s < lift.entry ? hasStartFloor(x, p.z) : Math.abs(x - next.x) <= half)
  p.grounded = onFloor && (p.grounded || caughtByFlight || (p.vy <= 0 && p.y <= floor))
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
