import { intake, propel, swimmingAt } from './swim.ts'
import { parkedCart, rollCart } from './treeCart.ts'
import { yardTree } from './repairYard.ts'
import { basinHeight,drain,drainCenter,checkpoints, clamp, courtyardWalls, depthAt, end, finalLantern, heading, lift, liftPose, routeAt, smooth, streamStart } from './route.ts'
import { kitTable, landingEnd } from './liftLanding.ts'
import { jumpLimit } from './home.ts'
import { serviceFloorHeight, serviceMaxZ, slideOnFlight } from './serviceWalk.ts'
import { createBroom } from './yardSweeping.ts'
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
  liftUnlocked?: boolean
  yaw: number
  pitch: number
}

export function neutral(): Input {
  return { forward: 0, side: 0, run: false, jump: false, vertical: 0, yaw: 0, pitch: 0 }
}

const hasStartFloor=(x:number,z:number)=> starterFloor(x,z) || serviceFloorHeight(x,z)!==null

export function spawn(checkpoint = 0) {
  const s = checkpoints[checkpoint]
  const { x, y } = routeAt(s)
  return {
    x: checkpoint === 0 ? homeX : x, y:checkpoint===0 ? deckHeight : y, z: checkpoint === 0 ? homeZ : -s, vx: 0, vy: 0, vz: 0, grounded: !swimmingAt(s),
    cart: parkedCart(), broom:createBroom(), serviceLamp:false, grace: .09, travel: 0, checkpoint, falling: false, intakeProgress: 0,
    liftProgress: s < lift.center ? 0 : 1,
    liftRequested: false,
  }
}

export type Player = ReturnType<typeof spawn>

export function reset(p: Player, input: Input, checkpoint = p.checkpoint,keepEquipment=checkpoint>0) {
  const tools=keepEquipment ? p.broom : null
  Object.assign(p, spawn(checkpoint))
  if(tools){
    p.broom=tools
    tools.windup=0;tools.blowing=false;tools.charge=0;tools.airJet=null
  }
  input.yaw = heading(-p.z)
  input.pitch = 0
  input.jump = false
  input.vertical = 0
}

// The interlock is visible outside the car. Only the inner panel can start a descent.
export function liftPanel(p:Player,powered=true,unlocked=powered): 'ready' | 'offline' | 'computer' | null {
  if(p.liftProgress || !p.grounded || p.liftRequested)return null
  if(!powered || !unlocked)return -p.z>=lift.entry-2 ? powered?'computer':'offline' : null
  return -p.z>=lift.center ? 'ready' : null
}

export function requestDescent(p:Player,powered=true,unlocked=powered) {
  if (liftPanel(p,powered,unlocked)==='ready') p.liftRequested=true
}

export function step(p: Player, input: Input, dt: number) {
  if(-p.z>=streamStart && -p.z<intake && !p.falling){
    // Use a separate station through the spiral, where actual Z reverses.
    const s=p.intakeProgress || -p.z
    const next=Math.min(intake,s+dt*(6.8+7.5*smooth(streamStart,drain-8,s)
      -8.7*smooth(drain-8,drain+2,s)+5.5*smooth(517,528,s)))
    p.intakeProgress=next
    input.jump=false
    p.grounded=false;p.grace=p.vx=p.vy=p.vz=0
    if(next<drain){
      p.x*=Math.exp(-dt*1.35)
      p.z=-next
      p.y=routeAt(next).y+.04
    }else if(next<520){
      const u=(next-drain)/15
      const radius=20*(1-u)**1.35
      const theta=2*Math.PI*1.16*u*u
      p.x=radius*Math.sin(theta)
      p.z=-drainCenter+radius*Math.cos(theta)
      p.y=basinHeight(radius)-.04-1.6*smooth(.57,1,u)
    }else{
      const k=smooth(520,527,next)
      p.x=0;p.z=-drainCenter-Math.max(0,next-drainCenter)*smooth(525,529,next)
      p.y=-50.64+(routeAt(next).y+50.64)*k
    }
    if(next===intake)p.intakeProgress=0
    return false
  }
  if(swimmingAt(-p.z) && !p.falling){
    propel(p,input,dt)
    return false
  }

  // Без ручного пульта (автоматический проезд) посадка остаётся мгновенной.
  const unlocked = input.gridPowered!==false && input.liftUnlocked!==false
  const waitingForE = input.liftPanel && !p.liftRequested && !p.liftProgress
  if (unlocked && !waitingForE && p.liftProgress < 1 && -p.z >= lift.center && p.grounded) {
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
  const maxS = downstairs ? end + 7 : !unlocked ? lift.entry-.76 : input.liftPanel ? lift.center : lift.exit - .65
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
  if (!downstairs && s<lift.center) p.liftRequested=false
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
    reset(p, input, downstairs && s<streamStart ? 1 : p.checkpoint)
    return true
  }
  return false
}
