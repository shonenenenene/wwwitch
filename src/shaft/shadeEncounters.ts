import type { BlowerJet } from './blowerAir.ts'
import type { FlareCollision } from './flareCollision.ts'
import { clamp,routeAt,smooth } from './route.ts'

export const shadeStations=[134,301,407] as const
const sizes=[3.1,2.95,2.9],height=[2.55,2.42,2.38]
export const shadeBurnDuration=1.6
export const shadeDriftDuration=1.06
export const shadeAirReach=9.2
export const shadeBase=-2.25
export const shadeCoreScale=(air:number,residue=0)=>(1-.64*smooth(.06,.98,air))*(1-.57*residue)
export type ShadeBurn={x:number;y:number;z:number;age:number}
export type ShadeState=ReturnType<typeof makeShades>[number]

export function makeShades(){
  return shadeStations.map((spawn,i)=>{
    const at=routeAt(spawn,1)
    return {id:i,spawn,x:at.x,y:at.y+height[i],z:-spawn,radius:sizes[i],activation:0,pursuit:0,burn:null as ShadeBurn|null,
      air:0,impulse:0,flowX:0,flowY:0,flowZ:0,dispersed:false,airAge:0}
  })
}
export function freshShade(s:ShadeState){
  return !s.burn&&!s.dispersed
}
const samples=[[0,-1.24],[0,-.56],[0,.16],[0,.86],[-.88,-1.04],[.88,-1.04],[-.88,-.27],[.88,-.27]] as const
// Soot is responsive to the dilute part of the jet, beyond the range that
// moves floor litter. Keep this envelope specific to these volumes.
function shadeExposure(jet:BlowerJet,x:number,y:number,z:number){
  const d=jet.direction,o=jet.origin,dx=x-o.x,dy=y-o.y,dz=z-o.z
  const forward=dx*d.x+dy*d.y+dz*d.z
  if(forward<.06||forward>=shadeAirReach)return 0
  const width=.23+.233*forward,radial2=Math.max(0,dx*dx+dy*dy+dz*dz-forward*forward)/(width*width)
  if(radial2>=1)return 0
  return (1-.57*forward/shadeAirReach)*smooth(.06,.35,forward)
    *(1-smooth(8,shadeAirReach,forward))*(1-smooth(.10,1,radial2))
}
function pressure(a:ShadeState,jet:BlowerJet,collision?:FlareCollision){
  if(Math.abs(a.z-jet.origin.z)>shadeAirReach+1)return 0
  let best=0
  const side=Math.hypot(jet.direction.x,jet.direction.z)||1
  for(const [offset,height] of samples){
    // Contact on a lateral billow counts, not only the mathematical centre.
    const x=a.x-offset*jet.direction.z/side,z=a.z+offset*jet.direction.x/side,y=a.y+height
    const power=shadeExposure(jet,x,y,z)*(offset ? .84 : 1)
    if(power<=best)continue
    const hit=collision?.(jet.origin,x-jet.origin.x,y-jet.origin.y,z-jet.origin.z)
    if(!hit||hit.t>.988)best=power
  }
  return best
}
export function stepShade(a:ShadeState,p:{x:number;y:number;z:number},dt:number,jet?:BlowerJet|null,collision?:FlareCollision){
  if(a.burn){a.burn.age+=dt;return false}
  if(a.dispersed){a.airAge+=dt;return false}
  const dist=Math.hypot(p.x-a.x,p.z-a.z)
  const awake=(1-smooth(14,24,dist))*Number(Math.abs(p.y+1.7-a.y)<7)
  const blend=1-Math.exp(-dt*3.1)
  a.activation+=blend*(awake-a.activation)
  if(awake<.004&&a.activation<.004)a.activation=0
  const pwr=jet?pressure(a,jet,collision):0
  if(jet&&pwr>0){
    const spring=1-Math.exp(-dt*11)
    a.flowX+=spring*(jet.direction.x-a.flowX)
    a.flowY+=spring*(jet.direction.y-a.flowY)
    a.flowZ+=spring*(jet.direction.z-a.flowZ)
    a.activation=Math.max(a.activation,pwr)
    a.air=clamp(a.air+dt*(.15+.81*pwr))
  }else{
    a.air=Math.max(0,a.air-dt*.72)
  }
  a.impulse+=(pwr-a.impulse)*(1-Math.exp(-dt*9))
  if(a.air>=1){
    a.dispersed=true
    a.airAge=0
    return true
  }
  // The fog cannot take shortcuts across an abyss. Move along the local
  // landing's profile, then drift back toward its own anchor when left alone.
  const s=-a.z,lateral=p.x-routeAt(-p.z,1).x
  const tracking=dist<11.2 && Math.abs(lateral)<7 && awake>.5
  a.pursuit=tracking?Math.min(6,a.pursuit+dt):0
  const target=tracking
    ? clamp(-p.z,a.spawn-12,a.spawn+21):a.spawn
  const speed=(.75+1.55*smooth(3.6,6,a.pursuit))*(1-.82*clamp(a.air+a.impulse*.44))
  const next=s+clamp(target-s,-speed*dt,speed*dt),r=routeAt(next,1)
  const margin=Math.max(0,r.width*.5-.38)
  const flank=tracking ? clamp(lateral,-margin,margin)*a.activation : 0
  a.z=-next
  a.x+=clamp(r.x+flank-a.x,-speed*dt,speed*dt)
  a.y=r.y+height[a.id]+(1-a.activation)*.25
  return false
}
