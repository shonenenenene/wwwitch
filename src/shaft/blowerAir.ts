import type { Vector3 } from 'three'
import { blowerObstructed,broomGround,collideBroom,type AirflowTarget,type Body,type CartLocation } from './broomCollision.ts'
import type { BroomState } from './yardSweeping.ts'

export type BlowerJet={origin:Body;direction:Body}

// A broadening jet follows the held nozzle, not a cursor-centred force field.
export function blowerStrength(b:BroomState,x:number,z:number,cart?:CartLocation){
  if(!b.held||b.rack!==1||!b.blowing||b.charge||b.airPitch>.32)return 0
  const dx=x-b.x,dz=z-b.z,c=Math.cos(b.yaw),s=Math.sin(b.yaw)
  const forward=-dx*s-dz*c,side=dx*c-dz*s-.15
  if(forward<.15||forward>7||Math.abs(side)>.43+.34*forward)return 0
  const surface=broomGround(x,z)
  if(surface==null||Math.abs(surface-b.y)>.46)return 0
  const pitch=b.airPitch-.12,co=Math.cos(pitch),si=Math.sin(pitch)
  const vertical=surface+.08-(b.y+1.39)
  const axis=forward*co+vertical*si, miss=vertical*co-forward*si
  const radius=.41+.34*axis
  if(axis<=0||axis>6.85||side*side+miss*miss>=radius*radius)return 0
  if(collideBroom({x:b.x+.15*c,y:b.y+1.39,z:b.z-.15*s},dx-.15*c,vertical,dz+.15*s,0,cart))return 0
  return (1-.63*axis/6.85)*Math.min(1,(6.85-axis)/.55)*(1-.78*(side*side+miss*miss)/(radius*radius))
}
// Props use the world-space nozzle, including the small yaw/pitch offset of
// the hand rig. Dry geometry tests and the first frame have a nominal fallback.
export function blowerJet(b:BroomState):BlowerJet|null {
  if(!b.held||b.rack!==1||!b.blowing||b.charge)return null
  if(b.airJet)return b.airJet
  const yaw=b.yaw+.18,pitch=b.airPitch-.12,co=Math.cos(pitch)
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw)
  const direction={x:-Math.sin(yaw)*co,y:Math.sin(pitch),z:-Math.cos(yaw)*co}
  return {origin:{x:b.x+.15*c+.95*direction.x,y:b.y+1.39+.95*direction.y,z:b.z-.15*s+.95*direction.z},direction}
}
export function coneExposure(jet:BlowerJet,x:number,y:number,z:number){
  const {origin:o,direction:d}=jet,dx=x-o.x,dy=y-o.y,dz=z-o.z
  const axis=dx*d.x+dy*d.y+dz*d.z
  if(axis<-.10||axis>=5.6)return 0
  const miss2=Math.max(0,dx*dx+dy*dy+dz*dz-axis*axis),radius=.18+.34*Math.max(0,axis)
  const fade=(a:number)=>{const t=Math.min(1,Math.max(0,a));return t*t*(3-2*t)}
  return (1-.66*Math.max(0,axis)/5.6)*fade((5.6-axis)/.65)*fade((axis+.1)/.22)*fade(1-miss2/(radius*radius))
}
export function jetExposure(jet:BlowerJet,x:number,y:number,z:number,cart?:CartLocation,target?:AirflowTarget){
  const power=coneExposure(jet,x,y,z)
  return power>0&&!blowerObstructed(jet.origin,{x,y,z},cart,target)?power:0
}
export function blowerExposure(b:BroomState,x:number,y:number,z:number,cart?:CartLocation,target?:AirflowTarget){
  const jet=blowerJet(b)
  return jet?jetExposure(jet,x,y,z,cart,target):0
}
export function dampBlowerDeflection(out:Vector3,x:number,y:number,z:number,dt:number,reduced:boolean){
  if(reduced){out.set(0,0,0);return}
  const blend=1-Math.exp(-Math.max(0,dt)*(x*x+y*y+z*z>out.lengthSq()?16:6.3))
  out.set(out.x+(x-out.x)*blend,out.y+(y-out.y)*blend,out.z+(z-out.z)*blend)
  if(out.lengthSq()<1e-8)out.set(0,0,0)
}
