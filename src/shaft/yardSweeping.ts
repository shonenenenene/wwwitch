import { yardProps, underShed } from './repairYard.ts'
import { homeX, homeZ, islandRadius } from './starter.ts'

export const broomReach=1.9
export const broomStrokeSeconds=.53
export function createBroom(){
  return {held:false, strokes:0, x:0, z:0, yaw:0, readyAt:-Infinity, collected:0}
}
export type BroomState=ReturnType<typeof createBroom>
export type BroomAction='takeBroom'|'returnBroom'|'sweep'

export function broomTarget(b:BroomState,x:number,z:number,grounded:boolean):BroomAction|null {
  if(!grounded || Math.hypot(x-homeX,z)>islandRadius-.2 || underShed(x,z))return null
  if(Math.abs(x-homeX)<4.58 && z>homeZ-2.22 && z<homeZ+1.47)return null
  const [rackX,rackZ]=yardProps.sweeper
  if(Math.hypot(x-rackX,z-rackZ)<1.36)return b.held ? 'returnBroom' : 'takeBroom'
  return b.held ? 'sweep' : null
}

// Do not strand the only broom in a different level. The walk to the lift is outside this envelope.
export function returnBroomIfAway(b:BroomState,x:number,z:number){
  if(b.held && Math.hypot(x-homeX,z)>islandRadius+1.8)b.held=false
}

export function useBroom(b:BroomState,target:BroomAction,x:number,z:number,yaw:number,now=performance.now()){
  if(broomTarget(b,x,z,true)!==target)return false
  if(target!=='sweep'){
    b.held=target==='takeBroom'
    return true
  }
  if(now<b.readyAt)return false
  b.readyAt=now+broomStrokeSeconds*1000
  b.strokes++
  b.x=x; b.z=z; b.yaw=yaw
  return true
}

// A wide, short fan in front of the player. Cannot clean through the house or behind the player.
export function insideSweep(b:BroomState,x:number,z:number){
  const dx=x-b.x,dz=z-b.z
  const front=-Math.sin(b.yaw)*dx-Math.cos(b.yaw)*dz
  const side=Math.cos(b.yaw)*dx-Math.sin(b.yaw)*dz
  return front>-.12 && front<broomReach && Math.abs(side)<.68+.26*Math.max(0,front) &&
    dx*dx+dz*dz<broomReach*broomReach
}
