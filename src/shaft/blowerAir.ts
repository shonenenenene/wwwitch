import type { Vector3 } from 'three'
import { blowerObstructed,broomGround,collideBroom,type AirflowTarget,type Body,type CartLocation } from './broomCollision.ts'
import type { BroomState } from './yardSweeping.ts'

export const blowerRange=8.8
export type BlowerJet={origin:Body;direction:Body}

// A broadening jet follows the held nozzle, not a cursor-centred force field.
export function blowerStrength(b:BroomState,x:number,z:number,cart?:CartLocation){
  if(!b.held||b.rack!==1||!b.blowing||b.charge||b.airPitch>.32)return 0
  const dx=x-b.x,dz=z-b.z,c=Math.cos(b.yaw),s=Math.sin(b.yaw)
  const forward=-dx*s-dz*c,side=dx*c-dz*s-.15
  if(forward<.12||forward>blowerRange||Math.abs(side)>.58+.38*forward)return 0
  const surface=broomGround(x,z)
  if(surface==null||Math.abs(surface-b.y)>.46)return 0
  const vertical=surface+.08-(b.y+1.39)
  const jet=blowerJet(b)
  if(!jet)return 0
  const {origin:o,direction:d}=jet
  const u=x-o.x,v=surface+.06-o.y,w=z-o.z
  const along=u*d.x+v*d.y+w*d.z
  const radial2=Math.max(0,u*u+v*v+w*w-along*along)
  const radius=.49+.335*forward
  if(along<-.22||radial2>=radius*radius)return 0
  if(collideBroom({x:b.x+.15*c,y:b.y+1.39,z:b.z-.15*s},dx-.15*c,vertical,dz+.15*s,0,cart))return 0
  const range=Math.max(0,forward-1.3)/1.94
  const falloff=1/(1+range*range)
  const rim=1-radial2/(radius*radius)
  return falloff*Math.min(1,(blowerRange-forward)/1.2)*rim*rim
}
// Props use the world-space nozzle, including the small yaw/pitch offset of
// the hand rig. Dry geometry tests and the first frame have a nominal fallback.
export function blowerJet(b:BroomState):BlowerJet|null {
  if(!b.held||b.rack!==1||!b.blowing||b.charge)return null
  if(b.airJet)return b.airJet
  const pitch=b.airPitch,co=Math.cos(pitch),si=Math.sin(pitch)
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw)
  const range=si<-.12?Math.min(blowerRange,1.7/-si):5
  const forward=co*(range-.56)-si*.31,up=si*(range-.56)+co*.31
  const length=Math.hypot(forward,up,.15)
  const direction={x:(-forward*s-.15*c)/length,y:up/length,z:(-forward*c+.15*s)/length}
  return {origin:{x:b.x+.15*c-.56*co*s-.31*si*s+.687*direction.x,
    y:b.y+1.7+.56*si-.31*co+.687*direction.y,z:b.z-.15*s-.56*co*c-.31*si*c+.687*direction.z},direction}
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
