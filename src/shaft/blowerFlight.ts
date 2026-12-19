import type { FlareCollision } from './flareCollision.ts'
import { broomGround,collideBroom,type CartLocation } from './broomCollision.ts'
import type { BroomFlight,BroomRest } from './yardSweeping.ts'

export const blowerCentre=[0,-.117,-.129] as const
const gravity=13.8
// Battery, fan, grip, and three samples of the thin extended tube.
const colliders=[
  [0,-.197,.079,.055],[0,-.197,-.107,.055],[0,-.116,-.121,.092],
  [0,.013,.024,.048],[0,-.087,-.284,.050],[0,-.087,-.464,.038],[0,-.087,-.645,.037],
] as const
const wrap=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle))
const cap=(x:number)=>Math.max(0,Math.min(x,1))

export function blowerOffset(x:number,y:number,z:number,yaw:number,pitch:number,roll:number){
  const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll)
  const u=x*cr-y*sr,v=x*sr+y*cr,w=v*sp+z*cp
  return {x:u*c+w*s,y:v*cp-z*sp,z:-u*s+w*c}
}

export type BlowerBody={bank:number;somersault:number;twist:number;on:number|null;stable:number}
type LiveFlight=BroomFlight & {blower:BlowerBody}
const direction=(yaw:number,pitch:number)=>blowerOffset(0,0,-1,yaw,pitch,0)
const origin=(lx:number,ly:number,lz:number,f:BroomFlight,pitch=f.pitch,bank=f.blower?.bank??0)=>blowerOffset(
  lx-blowerCentre[0],ly-blowerCentre[1],lz-blowerCentre[2],f.yaw,pitch,bank
)

export function throwBlower(x:number,z:number,floor:number,yaw:number,look:number,strength:number,aspect:number,cart?:CartLocation,shaft?:FlareCollision):LiveFlight{
  const power=cap(strength),facing=direction(yaw,look)
  const w=cap((aspect-.4)/.85),wide=w*w*(3-2*w)
  const pitch=look-.12,bank=.094
  // Release from the right hand, nudging the centre forward only if there is
  // clearance. The throw velocity stays on the crosshair, never the offset axis.
  const hand=blowerOffset(.116+.149*wide,-.196-.07*wide,-.64+.16*wide,yaw,look,0)
  const cog=blowerOffset(...blowerCentre,yaw,pitch,bank)
  const eye={x,y:floor+1.7,z},dx=hand.x+cog.x,dy=hand.y+cog.y,dz=hand.z+cog.z
  const stop=shaft ? shaft(eye,dx,dy,dz,.125) : collideBroom(eye,dx,dy,dz,.125,cart)
  const k=stop?Math.max(.09,stop.t-.08):1,speed=3.0+4.0*power
  return {x:eye.x+dx*k,y:eye.y+dy*k,z:eye.z+dz*k,yaw,pitch,
    vx:facing.x*speed,vy:facing.y*speed+.34,vz:facing.z*speed,
    spin:0,roll:0,age:0,settling:0,support:null,
    blower:{bank,somersault:-1.6-3.1*power,twist:.95+power*.54,on:null,stable:0}}
}

function lowPoint(f:BroomFlight){
  let low=Infinity
  for(const [x,y,z,r] of colliders)low=Math.min(low,origin(x,y,z,f).y-r)
  return low
}

function hasSupport(f:BroomFlight,y:number,cart?:CartLocation,shaft?:FlareCollision){
  for(const [x,ly,z,r] of colliders){
    const p=origin(x,ly,z,f)
    if(f.y+p.y-r>y+.16)continue
    const px=f.x+p.x,pz=f.z+p.z,ground=shaft?null:broomGround(px,pz)
    if(ground!==null&&Math.abs(ground-y)<.09)return true
    const probe={x:px,y:y+.095,z:pz}
    const contact=shaft?shaft(probe,0,-.119,0,.026):collideBroom(probe,0,-.119,0,.026,cart)
    if(contact&&contact.ny>.72)return true
  }
  return false
}

export function simulateBlower(f:LiveFlight,dt:number,cart?:CartLocation,shaft?:FlareCollision):BroomRest|null{
  const cast=(p:{x:number;y:number;z:number},dx:number,dy:number,dz:number,r:number)=>
    shaft ? shaft(p,dx,dy,dz,r) : collideBroom(p,dx,dy,dz,r,cart)
  const body=f.blower,span=Math.min(dt,.25),steps=Math.ceil(span*120)
  const step=span/Math.max(steps,1)
  for(let i=0;i<steps;i++){
    const pivot=body.on
    if(pivot!==null){
      if(!hasSupport(f,pivot,cart,shaft)){body.on=null;body.stable=0}
      else{
        const damping=Math.exp(-step*8),calm=Math.exp(-step*9)
        const dx=f.vx*step,dz=f.vz*step
        const wall=cast(f,dx,0,dz,.12)
        if(wall){f.vx*=.25;f.vz*=.25}
        else {f.x+=dx;f.z+=dz}
        f.vx*=damping;f.vz*=damping
        f.pitch=wrap(f.pitch)*calm;body.bank=wrap(body.bank)*calm
        f.y=pivot-lowPoint(f)+.002
        f.age+=step;body.stable+=step
        if(body.stable>=.42&&Math.hypot(f.vx,f.vz)<.10 && Math.abs(f.pitch)+Math.abs(body.bank)<.10){
          // The moulded battery feet are the stable resting side.
          return {x:f.x,y:pivot,z:f.z,yaw:f.yaw,balanced:true}
        }
        continue
      }
    }
    f.vy-=gravity*step
    const dx=f.vx*step,dy=f.vy*step,dz=f.vz*step
    const pitch=f.pitch+body.somersault*step,bank=body.bank+body.twist*step
    let time=1, impact:ReturnType<typeof collideBroom>=null,sourceY=0,pathY=0,radius=0
    for(const [x,y,z,r] of colliders){
      const a=origin(x,y,z,f),b=origin(x,y,z,f,pitch,bank)
      const sy=f.y+a.y,vy=dy+b.y-a.y
      const hit=cast({x:f.x+a.x,y:sy,z:f.z+a.z},dx+b.x-a.x,vy,dz+b.z-a.z,r)
      // The BVH reuses its result; copy the normal only for the earliest sample.
      if(hit&&hit.t<time){impact={...hit};time=hit.t;sourceY=sy;pathY=vy;radius=r}
    }
    f.x+=dx*time;f.y+=dy*time;f.z+=dz*time
    f.pitch=wrap(f.pitch+body.somersault*step*time);body.bank=wrap(body.bank+body.twist*step*time)
    f.age+=step
    if(!impact)continue
    const {nx,ny,nz}=impact
    // Low restitution: the heavy case thumps, briefly bounces, and settles.
    const impactSpeed=f.vx*nx+f.vy*ny+f.vz*nz
    f.x+=nx*.0012;f.y+=ny*.0012;f.z+=nz*.0012
    if(ny>.72){
      f.vx*=.61;f.vz*=.61;body.somersault*=.45;body.twist*=.55
      if(f.vy< -2.2 && f.age>.055){f.vy=Math.min(1.3,-f.vy*.24)}
      else {
        const y=sourceY+pathY*time-radius,h=shaft?null:broomGround(f.x,f.z)
        f.vy=0;body.on=h!=null&&Math.abs(h-y)<.003?h:y
      }
    }else{
      if(impactSpeed<0){const reflected=impactSpeed*1.28;f.vx-=nx*reflected;f.vy-=ny*reflected;f.vz-=nz*reflected}
      body.somersault*=.69;body.twist*=-.67
    }
  }
  return null
}
