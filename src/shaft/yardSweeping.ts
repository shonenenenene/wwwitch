import { releaseTool, takeTool } from './equipment.ts'
import type { FlareCollision } from './flareCollision.ts'
import type { BlowerJet } from './blowerAir.ts'
import { simulateBlower,throwBlower,type BlowerBody } from './blowerFlight.ts'
import { pivotPoint,repairShedSite,shedFront,yardProps, underShed, yardTree } from './repairYard.ts'
import { deckHeight, homeX, homeZ, starterFloor, starterHeight } from './starter.ts'
import { clearCabinReach } from './home.ts'
import { descent,serviceFloorHeight } from './serviceWalk.ts'
import { courtyardWalls } from './route.ts'
import { broomGround,collideBroom,landingClearance,type CartLocation } from './broomCollision.ts'

export const broomReach=1.3
export const broomHalfWidth=.174
export const broomBalance=.535
export const broomLength=1.38
export const broomRadius=.055
export const sweepSpan=.432
export const sweepCurve=.075/(sweepSpan*sweepSpan)
export const sweepStart=.19,sweepEnd=.73
export const broomGravity=15
export const broomStrokeSeconds=.61
export const sweepWindupMs=380

// Animation, the swept contact interval and the next input all share this clock.
// The longer run-up buys a faster pass across the floor and a longer recovery.
export function sweepProfile(force:number){
  const drive=force*force*(3-2*force)
  return {
    drive,seconds:broomStrokeSeconds+.17*drive,
    start:sweepStart+.09*drive*(2-drive),end:sweepEnd-.16*drive,
    span:sweepSpan+.31*drive,coast:.66*drive,
  }
}
export type SweepDirection=-1|1
export type BroomRest={x:number;y:number;z:number;yaw:number;balanced?:boolean}
export type BroomFlight=BroomRest & {vx:number;vy:number;vz:number;spin:number;roll:number;age:number;pitch:number;settling:number;support:number|null;blower?:BlowerBody}
export const broomHoldMs=820
const tapMs=245
const cap=(n:number)=>Math.max(0,Math.min(1,n))
type Position={x:number;y:number;z:number}
type ShaftLaunch=Position & {yaw:number;pitch:number;strength:number}
export function createBroom(){
  return {
    cleanup:{removed:new Set<number>(),total:0},
    owned:[false,false],rack:0,windup:0,force:0,blowing:false,inShaft:false,shaftLaunch:null as ShaftLaunch|null,airPitch:0,airAspect:1.55,airJet:null as BlowerJet|null,lost:[false,false],spareDrop:null as BroomRest|null,held:false,charge:0,flight:null as BroomFlight|null,drop:null as BroomRest|null,direction:-1 as SweepDirection,strokes:0,x:0,y:deckHeight,z:0,yaw:0,readyAt:-Infinity,collected:0,sweepAt:null as number|null,
  }
}
export type BroomState=ReturnType<typeof createBroom>
export const carriesBlower=(b:Pick<BroomState,'held'|'rack'>)=>b.held && b.rack===1
export type BroomAction='takeBroom'|'dropBroom'|'returnBroom'
export const broomRacks=[yardProps.sweeper,pivotPoint(repairShedSite,repairShedSite.x-1.50,shedFront+.448)]

export function throwShaftBlower(b:BroomState,p:Position,yaw:number,pitch:number,strength:number){
  if(!carriesBlower(b) || !(strength>0))return false
  releaseTool(b)
  b.inShaft=true;b.shaftLaunch={x:p.x,y:p.y,z:p.z,yaw,pitch,strength}
  b.drop=null
  return true
}

export function nearShaftBlower(b:BroomState,p:Position,yaw:number,reachBonus=0,wall?:FlareCollision){
  const rest=b.rack===1?b.drop:b.spareDrop
  if(!b.inShaft || b.owned[1] || b.flight || !rest)return false
  const dx=rest.x-p.x,dz=rest.z-p.z,dy=rest.y-p.y
  const d=Math.hypot(dx,dz)
  if(Math.abs(dy)>.7 || d>1.47+reachBonus || (d>.22&&-dx*Math.sin(yaw)-dz*Math.cos(yaw)<.25*d))return false
  const eye={x:p.x,y:p.y+1.55,z:p.z}
  return (wall?.lampProbe?.(eye,dx,dy-1.26,dz)??1)>.98
}

export function takeShaftBlower(b:BroomState,p:Position,yaw:number,reachBonus=0){
  if(!nearShaftBlower(b,p,yaw,reachBonus))return false
  takeTool(b,1)
  return true
}

export function nearestBroom(b:BroomState,x:number,z:number,y:number,reachBonus=0){
  let nearest=null,best=1.62+reachBonus
  for(let rack=0;rack<2;rack++){
    if(b.owned[rack] || b.lost[rack] || (rack===1&&b.inShaft))continue
    const rest=rack===b.rack?b.drop:b.spareDrop
    if(!rest && (rack===1 ? !underShed(x,z) : underShed(x,z)||(Math.abs(x-homeX)<4.58 && z>homeZ-2.22 && z<homeZ+1.47)))continue
    const ox=rest?.x??broomRacks[rack][0],oz=rest?.z??broomRacks[rack][1]
    const distance=Math.hypot(x-ox,z-oz)
    if(distance>=best || Math.abs(y-(rest?.y??deckHeight))>(rest && rest.y>y ? 1.48 : .62))continue
    if(y>=deckHeight-1 && !clearCabinReach(x,z,ox,oz))continue
    nearest={rack,rest,x:ox,z:oz};best=distance
  }
  return nearest
}

function ground(x:number,z:number){
  return serviceFloorHeight(x,z) ?? (starterFloor(x,z)?starterHeight(x,z):null)
}
function onGround(x:number,z:number,y:number){
  const h=ground(x,z)
  return h!==null && Math.abs(h-y)<.65
}

export function broomTarget(b:BroomState,x:number,z:number,grounded:boolean,y=deckHeight,reachBonus=0):BroomAction|null {
  if(!grounded || b.flight)return null
  if(b.held){
    if(!onGround(x,z,y))return null
    const [rackX,rackZ]=broomRacks[b.rack]
    return (!b.rack || underShed(x,z)) && Math.hypot(x-rackX,z-rackZ)<1.62 && Math.abs(y-deckHeight)<.6 && clearCabinReach(x,z,rackX,rackZ)
      ? 'returnBroom' : 'dropBroom'
  }
  return nearestBroom(b,x,z,y,reachBonus)?'takeBroom':null
}

export function heldToolRelease(b:BroomState,x:number,z:number,y:number,strength:number):BroomAction|'throw'|null{
  if(!b.held)return null
  if(strength>0)return 'throw'
  const target=broomTarget(b,x,z,true,y)
  // The blower can be returned to its wall but cannot be accidentally dropped by a tap.
  return b.rack===1 && target==='dropBroom' ? null : target
}

function solidAt(x:number,z:number,y:number,cart?:CartLocation){
  if(y<deckHeight-.65)return false
  const blocked=(cx:number,cz:number,w:number,d:number,a:number)=>{
    const dx=x-cx,dz=z-cz,c=Math.cos(a),s=Math.sin(a)
    return Math.abs(dx*c-dz*s)<w*.5+.11 && Math.abs(dx*s+dz*c)<d*.5+.11
  }
  return courtyardWalls.some(([cx,cz,w,d,a=0])=>blocked(cx,cz,w,d,a)) ||
    !!(cart && blocked(cart.x,cart.z,yardTree.width,yardTree.depth,cart.yaw))
}
function restPoint(x:number,z:number,y:number,yaw:number,cart?:CartLocation):BroomRest|null{
  const h=ground(x,z)
  if(h===null || Math.abs(h-y)>.65)return null
  const nx=-Math.sin(yaw),nz=-Math.cos(yaw)
  // Sweep a short release path; never park the handle on the other side of a wall or a gap.
  let rest:BroomRest={x,z,y:h,yaw}
  for(let dist=.14;dist<=1.13;dist+=.14){
    const px=x+nx*dist,pz=z+nz*dist,fy=ground(px,pz)
    if(fy===null||Math.abs(fy-rest.y)>.28)break
    if(solidAt(px,pz,fy,cart))break
    rest={x:px,z:pz,y:fy,yaw}
  }
  return rest
}
export function useBroom(b:BroomState,target:BroomAction|'sweep'|'throw',x:number,z:number,yaw:number,
  now=performance.now(),direction:SweepDirection=-1,y=deckHeight,cart?:CartLocation,strength=0,pitch=0,reachBonus=0){
  if(target==='throw'){
    if(!b.held || !onGround(x,z,y))return false
    releaseTool(b)
    const amount=cap(strength),floor=ground(x,z)!
    if(b.rack===1){
      b.flight=throwBlower(x,z,floor,yaw,pitch,amount,b.airAspect,cart)
      return true
    }
    // The flight tracks the balance point, between the heavy straw and hands.
    const c=Math.cos(yaw),s=Math.sin(yaw),ct=Math.cos(pitch),st=Math.sin(pitch)
    const forward=.95*ct-.44*st,ox=-.31*c-forward*s,oz=.31*s-forward*c
    const vertical=.95*st-.44*ct
    const eye={x,y:floor+1.7,z}
    const near=collideBroom(eye,ox,vertical,oz,broomRadius,cart)
    const path=near?Math.max(0,near.t-.035):1
    const speed=4.2+amount*6.8
    b.flight={x:x+ox*path,y:eye.y+vertical*path,z:z+oz*path,yaw,pitch,age:0,
      vx:-s*ct*speed,vy:st*speed,vz:-c*ct*speed,spin:0,roll:3.4+amount*6.3,settling:0,support:null}
    return true
  }
  if(target==='sweep'){
    if(b.rack!==0 || !b.held || b.charge>0 || now<b.readyAt)return false
    b.strokes++;b.direction=direction;b.force=cap(strength);b.windup=0
    b.readyAt=now+sweepProfile(b.force).seconds*1000
    aimStroke(b,x,y,z,yaw,pitch,cart)
    return true
  }
  if(target==='takeBroom'){
    if(b.flight || b.shaftLaunch)return false
    const selected=nearestBroom(b,x,z,y,reachBonus)
    if(!selected)return false
    takeTool(b,selected.rack)
    return true
  }
  if(broomTarget(b,x,z,true,y,reachBonus)!==target)return false
  if(target==='dropBroom'){
    const place=restPoint(x,z,y,yaw,cart)
    if(!place)return false
    b.drop=place
  }else b.drop=null
  releaseTool(b)
  return true
}

// At rest the centre may be clear while the handle crosses a wall. Check
// the shaft and the fan once at landing, trying the smallest turns first.
function landing(f:BroomFlight,y:number,cart?:CartLocation):BroomRest{
  const best={x:f.x,y,z:f.z,yaw:f.yaw,balanced:true}
  const center={x:f.x,y:f.y,z:f.z},handle=broomLength-broomBalance
  const space=landingClearance(f,handle+.22,cart)
  let clearance=-1
  // In a narrow corner, allow a final short slide on the same level.
  for(let j=0;j<=24;j++){
    if(j){
      const shift=.05*Math.ceil(j/8)
      const dx=shift*Math.sin(j*Math.PI/4),dz=shift*Math.cos(j*Math.PI/4)
      center.x=f.x+dx;center.z=f.z+dz
      if(broomGround(center.x,center.z)!==y || space(f,dx,dz,broomRadius)<1)continue
    }
    for(let i=0;i<48;i++){
      const yaw=f.yaw+(i%2 ? i+1 : -i)*Math.PI/48
      const s=Math.sin(yaw),c=Math.cos(yaw)
      let free=space(center,s*handle,c*handle,.03)
      for(const edge of [0,-broomHalfWidth,broomHalfWidth]){
        if(free<=clearance)break
        free=Math.min(free,space(center,c*edge-s*broomBalance,-s*edge-c*broomBalance,.021))
      }
      if(free>clearance){
        best.x=center.x;best.z=center.z;best.yaw=yaw;clearance=free
        if(free===1)return best
      }
    }
  }
  return best
}

// High throws pass above the rails; low throws meet the actual posts, bars
// and finite slab edges. Retain the single physical item unless it falls
// below all reachable geometry.
export function stepBroom(b:BroomState,dt:number,cart?:CartLocation,shaft?:FlareCollision){
  if(b.shaftLaunch&&shaft){
    const {x,y,z,yaw,pitch,strength}=b.shaftLaunch
    b.shaftLaunch=null;b.flight=throwBlower(x,z,y,yaw,pitch,strength,b.airAspect,undefined,shaft)
  }
  const f=b.flight
  if(!f || !(dt>0))return
  if(f.blower){
    // Keep the same live body throughout its physical route and on release.
    const floor=b.inShaft?shaft:undefined
    if(b.inShaft&&!floor)return
    const rest=simulateBlower(f as typeof f & {blower:BlowerBody},dt,cart,floor)
    if(rest){b.drop=rest;b.flight=null}
    else if(f.y<(b.inShaft?-158:descent.bottom-7)){b.lost[b.rack]=true;b.flight=null}
    return
  }
  const span=Math.min(.25,dt),n=Math.ceil(span*120),h=span/n, r=broomRadius
  for(let i=0;i<n;i++){
    f.vy-=broomGravity*h
    let time=h
    for(let bounce=0;time>1e-6&&bounce<3;bounce++){
      const dx=f.vx*time,dy=f.vy*time,dz=f.vz*time
      const contact=collideBroom(f,dx,dy,dz,r,cart), t=contact?.t??1
      f.x+=dx*t;f.y+=dy*t;f.z+=dz*t
      if(!contact){
        if(f.support===null || Math.abs(f.y-f.support)>.014 || f.vy<-.34){f.settling=0;f.support=null}
        else { const slow=Math.exp(-10*h);f.vx*=slow;f.vz*=slow;f.roll*=slow;f.settling+=h }
        break
      }
      const {nx,ny,nz}=contact
      f.x+=nx*.001;f.y+=ny*.00012;f.z+=nz*.001
      const energy=f.vx*nx+f.vy*ny+f.vz*nz
      if(ny===1&&energy> -1.32){
        const slow=Math.exp(-10*h)
        f.vy=0;f.vx*=slow;f.vz*=slow;f.roll*=slow
        f.settling+=h;f.support=f.y
        const base=broomGround(f.x,f.z)
        // Settle without translating the grip through the floor. Rest points on
        // reachable furniture can be picked up too; they don't jump to the rack.
        if(f.settling>.12&&Math.hypot(f.vx,f.vz)<.17){
          b.drop=landing(f,base!==null&&Math.abs(base+r-f.y)<.045?base:f.y-r,cart)
          b.flight=null;return
        }
        // Spend the surviving horizontal displacement under friction between contacts.
        const residue=time*(1-t), lx=f.vx*residue,lz=f.vz*residue
        const side=collideBroom(f,lx,0,lz,r,cart),free=side?.t??1
        f.x+=lx*free;f.z+=lz*free
        break
      }
      f.settling=0;f.support=null
      if(energy<0){
        const recoil=energy*(ny===1?1.26:1.37)
        f.vx-=nx*recoil;f.vy-=ny*recoil;f.vz-=nz*recoil
      }
      if(ny===1){f.vx*=.64;f.vz*=.64}
      f.roll*=ny===1?.60:.76
      time*=1-t
    }
    f.spin+=f.roll*h;f.age+=h
    if(f.y<descent.bottom-7){b.lost[b.rack]=true;b.flight=null;return}
  }
}

export function aimStroke(b:BroomState,x:number,y:number,z:number,yaw:number,pitch:number,cart?:CartLocation){
  b.x=x;b.y=y;b.z=z;b.yaw=yaw;b.sweepAt=null
  if(pitch>-.75 || !onGround(x,z,y))return
  // End just under the aimed floor. A longer ray can exit the platform
  // after crossing the floor, hiding valid contacts near the rim.
  const endX=x-Math.sin(yaw)*Math.cos(pitch)*2.46,endZ=z-Math.cos(yaw)*Math.cos(pitch)*2.46
  const length=broomGround(endX,endZ)===null ? Math.min(2.46,1.72/-Math.sin(pitch)) : 2.46
  const plane=Math.cos(pitch)*length,dx=-Math.sin(yaw)*plane,dz=-Math.cos(yaw)*plane
  const eye={x,y:y+1.7,z}
  const hit=collideBroom(eye,dx,Math.sin(pitch)*length,dz,0,cart)
  if(!hit||hit.ny!==1)return
  const floor=broomGround(x+dx*hit.t,z+dz*hit.t)
  if(floor!==null && Math.abs(floor-y)<.28 && Math.abs(eye.y+Math.sin(pitch)*length*hit.t-floor)<.03)
    b.sweepAt=Math.max(.36,Math.min(1.18,plane*hit.t))
}

export function createBroomHold(){
  type Source='key'|'button'|number
  let press:{source:Source;broom:BroomState;at:number}|null=null
  function cancel(){
    if(press)press.broom.charge=0
    press=null
  }
  return {
    begin(source:Source,broom:BroomState,now:number){
      if(press || !broom.held)return false
      press={source,broom,at:now};broom.charge=.002;return true
    },
    update(broom:BroomState,now:number){
      if(press?.broom!==broom || !broom.held){cancel();return 0}
      return broom.charge=Math.max(.002,cap((now-press.at)/broomHoldMs))
    },
    finish(source:Source,broom:BroomState,now:number){
      if(press?.source!==source)return null
      const elapsed=now-press.at,valid=press.broom===broom&&broom.held
      cancel()
      return !valid?null:elapsed<tapMs?0:cap(.22+.78*(elapsed-tapMs)/(broomHoldMs-tapMs))
    },
    owns(source:Source){return press?.source===source},
    cancel,
  }
}

export function sweepSide(progress:number,direction:SweepDirection,profile=sweepProfile(0)){
  const {start,end,coast,span}=profile
  const t=cap((progress-start)/(end-start))
  const eased=t*t*(3-2*t)
  // A loaded swing is already moving on touchdown and still moving at lift-off.
  return direction*span*(2*(eased+coast*(t-eased))-1)
}
export function sweepFront(distance:number,side:number){
  return distance-sweepCurve*side*side
}

// Sweep the working edge between successive samples, including the margin
// of the wrapper/can. A skipped frame cannot leave holes in the stroke.
export function insideSweep(b:BroomState,x:number,z:number,from=-sweepProfile(b.force).span,to=sweepProfile(b.force).span,cart?:CartLocation){
  if(b.sweepAt===null)return false
  const dx=x-b.x,dz=z-b.z
  const front=-Math.sin(b.yaw)*dx-Math.cos(b.yaw)*dz
  const side=Math.cos(b.yaw)*dx-Math.sin(b.yaw)*dz
  const nearest=Math.max(Math.min(from,to),Math.min(Math.max(from,to),side))
  if(Math.abs(side-nearest)>broomHalfWidth+.038 || Math.abs(front-sweepFront(b.sweepAt,nearest))>.144 ||
    front<=0 || dx*dx+dz*dz>broomReach*broomReach)return false
  const floor=broomGround(x,z)
  if(floor===null || Math.abs(b.y-floor)>.14)return false
  return clearCabinReach(b.x,b.z,x,z) && !collideBroom({x:b.x,y:b.y+.12,z:b.z},dx,0,dz,.026,cart)
}
