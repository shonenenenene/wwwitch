import { yardProps, underShed, yardTree } from './repairYard.ts'
import { deckHeight, homeX, homeZ, starterFloor, starterHeight } from './starter.ts'
import { clearCabinReach } from './home.ts'
import { descent,serviceFloorHeight } from './serviceWalk.ts'
import { courtyardWalls } from './route.ts'
import { broomGround,collideBroom,type CartLocation } from './broomCollision.ts'

export const broomReach=1.9
export const broomGravity=15
export const broomStrokeSeconds=.53
export type SweepDirection=-1|1
export type BroomRest={x:number;y:number;z:number;yaw:number}
export type BroomFlight=BroomRest & {vx:number;vy:number;vz:number;spin:number;roll:number;age:number;pitch:number;settling:number;support:number|null}
export const broomHoldMs=820
const tapMs=245
const cap=(n:number)=>Math.max(0,Math.min(1,n))
export function createBroom(){
  return {held:false,charge:0,flight:null as BroomFlight|null,drop:null as BroomRest|null,direction:-1 as SweepDirection,strokes:0,x:0,y:deckHeight,z:0,yaw:0,readyAt:-Infinity,collected:0,sweepAt:null as number|null}
}
export type BroomState=ReturnType<typeof createBroom>
export type BroomAction='takeBroom'|'dropBroom'|'returnBroom'
const [rackX,rackZ]=yardProps.sweeper

function ground(x:number,z:number){
  return serviceFloorHeight(x,z) ?? (starterFloor(x,z)?starterHeight(x,z):null)
}
function onGround(x:number,z:number,y:number){
  const h=ground(x,z)
  return h!==null && Math.abs(h-y)<.65
}

export function broomTarget(b:BroomState,x:number,z:number,grounded:boolean,y=deckHeight):BroomAction|null {
  if(!grounded || b.flight)return null
  if(b.held){
    if(!onGround(x,z,y))return null
    return Math.hypot(x-rackX,z-rackZ)<1.62 && Math.abs(y-deckHeight)<.6 && clearCabinReach(x,z,rackX,rackZ)
      ? 'returnBroom' : 'dropBroom'
  }
  const rest=b.drop
  if(!rest && (underShed(x,z)||(Math.abs(x-homeX)<4.58 && z>homeZ-2.22 && z<homeZ+1.47)))return null
  const ox=rest?.x??rackX,oz=rest?.z??rackZ
  if(Math.abs(y-(rest?.y??deckHeight))>(rest && rest.y>y ? 1.48 : .62) || Math.hypot(x-ox,z-oz)>=1.62)return null
  return y<deckHeight-1 || clearCabinReach(x,z,ox,oz)?'takeBroom':null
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
  now=performance.now(),direction:SweepDirection=-1,y=deckHeight,cart?:CartLocation,strength=0,pitch=0){
  if(target==='throw'){
    if(!b.held || !onGround(x,z,y))return false
    const amount=cap(strength),floor=ground(x,z)!
    // The local hand socket follows YXZ camera pitch and yaw. The draw-to-release
    // animation is blended separately; the collision sweep starts at this tip.
    const c=Math.cos(yaw),s=Math.sin(yaw),ct=Math.cos(pitch),st=Math.sin(pitch)
    const forward=.95*ct-.44*st,ox=-.31*c-forward*s,oz=.31*s-forward*c
    const vertical=.95*st-.44*ct
    const eye={x,y:floor+1.7,z}
    const near=collideBroom(eye,ox,vertical,oz,.055,cart)
    const path=near?Math.max(0,near.t-.035):1
    const speed=4.2+amount*6.8
    b.flight={x:x+ox*path,y:eye.y+vertical*path,z:z+oz*path,yaw,pitch,age:0,
      vx:-s*ct*speed,vy:st*speed,vz:-c*ct*speed,spin:0,roll:2.2+amount*7.3,settling:0,support:null}
    b.held=false;b.charge=0;b.readyAt=-Infinity
    return true
  }
  if(target==='sweep'){
    if(!b.held || b.charge>0 || now<b.readyAt || !onGround(x,z,y))return false
    b.readyAt=now+broomStrokeSeconds*1000
    b.strokes++;b.direction=direction;b.x=x;b.y=y;b.z=z;b.yaw=yaw
    b.sweepAt=sweepGround(x,y,z,yaw,pitch,cart)
    return true
  }
  if(broomTarget(b,x,z,true,y)!==target)return false
  if(target==='dropBroom'){
    const place=restPoint(x,z,y,yaw,cart)
    if(!place)return false
    b.drop=place
  }else b.drop=null
  b.held=target==='takeBroom';b.charge=0;b.readyAt=-Infinity
  return true
}

// High throws pass above the rails; low throws meet the actual posts, bars
// and finite slab edges. Retain the single physical item unless it falls
// below all reachable geometry.
export function stepBroom(b:BroomState,dt:number,cart?:CartLocation){
  const f=b.flight
  if(!f || !(dt>0))return
  const span=Math.min(.25,dt),n=Math.ceil(span*120),h=span/n, r=.055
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
          b.drop={x:f.x,y:base!==null&&Math.abs(base+r-f.y)<.045?base:f.y-r,z:f.z,yaw:f.yaw}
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
    if(f.y<descent.bottom-7){b.flight=null;return}
  }
}

function sweepGround(x:number,y:number,z:number,yaw:number,pitch:number,cart?:CartLocation){
  if(pitch>-.35)return null
  const plane=Math.cos(pitch)*2.46,dx=-Math.sin(yaw)*plane,dz=-Math.cos(yaw)*plane
  const eye={x,y:y+1.7,z}
  const hit=collideBroom(eye,dx,Math.sin(pitch)*2.46,dz,0,cart)
  if(!hit||hit.ny!==1)return null
  const floor=broomGround(x+dx*hit.t,z+dz*hit.t)
  return floor!==null&&Math.abs(floor-y)<.55 ? plane*hit.t : null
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

// A wide, short fan in front of the player. Cannot clean through the house or behind the player.
export function insideSweep(b:BroomState,x:number,z:number){
  const dx=x-b.x,dz=z-b.z
  const front=-Math.sin(b.yaw)*dx-Math.cos(b.yaw)*dz
  const side=Math.cos(b.yaw)*dx-Math.sin(b.yaw)*dz
  return b.sweepAt!==null && Math.abs(front-b.sweepAt)<.96 && front>-.12 && front<broomReach && Math.abs(side)<.68+.26*Math.max(0,front) &&
    dx*dx+dz*dz<broomReach*broomReach && Math.abs(b.y-starterHeight(x,z))<.55 && clearCabinReach(b.x,b.z,x,z)
}
