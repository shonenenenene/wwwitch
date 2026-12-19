import { cabin,homeWalls } from './home.ts'
import { engineerSeat,pivotPoint,repairShedSite,seatPivot,seatArmOffset,yardWalls,yardProps,yardTree } from './repairYard.ts'
import { approach,deckHeight,homeX,homeZ,starterHeight,starterFloor,islandRadius } from './starter.ts'
import { islandRailPaths } from './layers/islandDeck.ts'
import { apron,apronRailInset,apronPortal,descent,descentPoint,panelSite,serviceFloorHeight,servicePoint } from './serviceWalk.ts'

export type CartLocation={x:number;z:number;yaw:number}
export type Body={x:number;y:number;z:number}
type Shape=readonly [number,number,number,number,number,number,number,number]
type Contact={t:number;nx:number;ny:number;nz:number}
const shape=(x:number,y:number,z:number,w:number,h:number,d:number,a=0):Shape=>
  [x,y,z,w*.5,h*.5,d*.5,Math.cos(a),Math.sin(a)]
const fixed:Shape[]=[
  ...homeWalls.map(([x,z,w,d,a=0],i)=>{
    const h=i===1||i===4?cabin.height:i<8?(i===2||i===5?1.03:cabin.height):1.02
    return shape(homeX+x,deckHeight+h*.5,homeZ+z,w,h,d,a)
  }),
  shape(homeX,deckHeight+cabin.height+.07,homeZ+(cabin.back+cabin.front)*.5,2*cabin.half+.14,.14,cabin.back-cabin.front+.13),
  ...yardWalls.map(([x,z,w,d,a=0],i)=>{
    const h=yardWalls[i]===engineerSeat ? 1.32 : i<7?2.54:[.95,.95,.85,.85,2.4,2.2,.88,1.14,1.14,.90,.85][i-7]??1
    return shape(x,deckHeight+h*.5,z,w,h,d,a)
  }),
  shape(repairShedSite.x,deckHeight+2.55,repairShedSite.z,repairShedSite.width,.16,repairShedSite.depth,repairShedSite.yaw),
  shape(panelSite.x,panelSite.y+.93,panelSite.z,1.42,1.86,.73,panelSite.yaw),
  shape(47.7,4.0,-1,.60,8,6),shape(-20.9,1.7,-16,.20,3.4,6),
]
function railSegment(a:Body,b:Body,r:number){
  const dx=b.x-a.x,dz=b.z-a.z
  fixed.push(shape((a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5,
    Math.hypot(dx,dz)+.022,Math.abs(a.y-b.y)+2*r,2*r,Math.atan2(-dz,dx)))
}
const floorRail=(x:number,z:number)=>starterHeight(x,z)
for(const line of islandRailPaths())for(let j=1;j<line.length;j++){
  const [ax,az]=line[j-1],[bx,bz]=line[j],n=Math.ceil(Math.hypot(bx-ax,bz-az)/1.65)
  const point=(k:number,h:number)=>{
    const x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n
    return {x,z,y:floorRail(x,z)+h}
  }
  for(let k=0;k<=n;k++){
    const p=point(k,.51)
    fixed.push(shape(p.x,p.y,p.z,.10,1.04,.10))
    if(k>0)for(const [y,r] of [[.48,.032],[.98,.048]])railSegment(point(k-1,y),point(k,y),r)
  }
}
const p3=([x,y,z]:readonly number[]):Body=>({x,y,z})
const {right,left,front,back}=apron,e=apronRailInset
const perimeter=[
  [right+e,front+e,apronPortal.lo,front+e],[apronPortal.hi,front+e,left-e,front+e],
  [left-e,front+e,left-e,back-e],[left-e,back-e,right+e,back-e],[right+e,back-e,right+e,front+e],
]
for(const [a,b,c,d] of perimeter)for(const [y,r] of [[.14,.053],[.52,.025],[1.04,.042]])
  railSegment(p3(servicePoint(a,y,b)),p3(servicePoint(c,y,d)),r)
for(const side of [-1,1]) for(let i=1;i<=descent.treads;i++){
  const edge=(k:number,h:number)=>p3(descentPoint(k*descent.run/descent.treads,
    descent.bottom+k/descent.treads*(deckHeight-descent.bottom)+h,side*(descent.half-.024)))
  for(const [h,r] of [[.055,.053],[.52,.023],[.99,.042]])railSegment(edge(i-1,h),edge(i,h),r)
}

export function broomGround(x:number,z:number){
  const service=serviceFloorHeight(x,z)
  const upper=starterFloor(x,z)||Math.hypot(x-homeX,z)<islandRadius-.11||
    approach.some(a=>x>a.x0+.09&&x<a.x1-.09&&z>a.z0+.09&&z<a.z1-.09)
  return service ?? (upper ? starterHeight(x,z):null)
}
function hitBox(b:Shape,source:Body,dx:number,dy:number,dz:number,r:number,best:number):Contact|null{
  const [x,y,z,w,h,d,c,s]=b, u=source.x-x,v=source.z-z
  const p0=u*c-v*s,p1=source.y-y,p2=u*s+v*c
  const d0=dx*c-dz*s,d1=dy,d2=dx*s+dz*c
  let enter=0,exit=best,axis=-1,sign=0
  for(let i=0;i<3;i++){
    const p=i===0?p0:i===1?p1:p2,vel=i===0?d0:i===1?d1:d2,half=(i===0?w:i===1?h:d)+r
    if(Math.abs(vel)<1e-8){if(Math.abs(p)>half)return null;continue}
    const near=(-(vel>0?half:-half)-p)/vel,far=((vel>0?half:-half)-p)/vel
    if(near>=enter){enter=near;axis=i;sign=vel>0?-1:1}
    exit=Math.min(exit,far)
    if(enter>exit)return null
  }
  if(axis<0 || (axis!==1 && enter<=.00001 && exit<=1e-8))return null
  return {t:enter,nx:axis===0?sign*c:axis===2?sign*s:0,ny:axis===1?sign:0,nz:axis===0?-sign*s:axis===2?sign*c:0}
}
export type AirflowTarget='bonsai'|'scarf'|'engineer'
// The walk/throw proxy fills the entire seat. Air needs to pass through the
// openings below the grating and around the stone feet.
const benchShape=(u:number,y:number,d:number,w:number,h:number,l:number)=>{
  const [x,z]=pivotPoint(seatPivot,seatPivot.x+u,seatPivot.z+d)
  return shape(x,deckHeight+y,z,w,h,l,seatPivot.yaw)
}
const benchSolid=[
  benchShape(0,.456,.06,2.24,.088,.64),
  benchShape(0,.865,-.283,2.24,.32,.16),
  ...[-1,1].map(s=>benchShape(s*(seatArmOffset-.08),.19,.027,.388,.38,.616)),
]
const apronObjectsStart=homeWalls.length+1
const benchIndex=apronObjectsStart+yardWalls.findIndex(w=>w[0]===yardProps.seat[0]&&w[1]===yardProps.seat[1])
const engineerIndex=apronObjectsStart+yardWalls.indexOf(engineerSeat)
export function blowerObstructed(a:Body,b:Body,cart?:CartLocation,target?:AirflowTarget){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
  const hits=(s:Shape)=>Math.abs(a.x-s[0])<=s[3]+s[5]+Math.abs(dx) &&
    Math.abs(a.y-s[1])<=s[4]+Math.abs(dy) &&
    Math.abs(a.z-s[2])<=s[3]+s[5]+Math.abs(dz) &&
    !!hitBox(s,a,dx,dy,dz,0,.993)
  for(let i=0;i<fixed.length;i++){
    if(i===benchIndex || i===engineerIndex&&target==='engineer')continue
    if(hits(fixed[i]))return true
  }
  for(const s of benchSolid)if(hits(s))return true
  if(cart){
    // FLORA-11 is open above its planter, except for the side curtain target.
    const bottom=target==='bonsai'?.70:2.7
    if(hits(shape(cart.x,deckHeight+bottom*.5,cart.z,yardTree.width,bottom,yardTree.depth,cart.yaw)))return true
  }
  return false
}
// The broom may need to swivel as it settles. Only check the nearby props
// at this height when testing the horizontal rays for candidate poses.
export function landingClearance(center:Body,reach:number,cart?:CartLocation){
  const nearby=fixed.filter(([x,y,z,w,h,d])=>Math.abs(center.y-y)<=h+.05 &&
    Math.abs(center.x-x)<=w+d+reach && Math.abs(center.z-z)<=w+d+reach)
  if(cart)nearby.push(shape(cart.x,deckHeight+1.35,cart.z,yardTree.width,2.7,yardTree.depth,cart.yaw))
  return (source:Body,dx:number,dz:number,r:number)=>{
    let free=1
    for(const box of nearby){
      const hit=hitBox(box,source,dx,0,dz,r,free)
      if(hit)free=hit.t
    }
    return free
  }
}
export function collideBroom(source:Body,dx:number,dy:number,dz:number,r=.06,cart?:CartLocation):Contact|null{
  let hit:Contact|null=null, max=1
  const x=source.x+dx,z=source.z+dz,y=source.y+dy
  // Floors are finite downward-facing boundaries, not infinitely tall walls at the deck edge.
  const floor=broomGround(x,z),from=broomGround(source.x,source.z)
  if(floor!==null&&dy<0&&y<floor+r&&source.y>=(from??floor)+r-.008&&
    (source.y>=floor+r-.008 || (from!==null&&Math.abs(floor-from)<.15))){
    let lo=0,hi=1
    for(let i=0;i<8;i++){
      const t=(lo+hi)*.5,h=broomGround(source.x+t*dx,source.z+t*dz)
      if(h!==null&&source.y+t*dy<=h+r)hi=t
      else lo=t
    }
    max=hi;hit={t:max,nx:0,ny:1,nz:0}
  }
  const check=(b:Shape)=>{
    if(Math.abs(source.y-b[1])>b[4]+r+Math.abs(dy) || Math.abs(source.x-b[0])>b[3]+b[5]+r+Math.abs(dx) ||
      Math.abs(source.z-b[2])>b[3]+b[5]+r+Math.abs(dz))return
    const contact=hitBox(b,source,dx,dy,dz,r,max)
    if(contact){hit=contact;max=contact.t}
  }
  for(const b of fixed)check(b)
  if(cart)check(shape(cart.x,deckHeight+1.35,cart.z,yardTree.width,2.7,yardTree.depth,cart.yaw))
  // Approximate the finite concrete fascia at slab level only. Catch a shallow
  // approach to a side face without adding any wall above its visible top.
  if(!hit && floor!==null && y<floor+r && y>floor-1.6){
    if(from===null || from<floor-.08){
      const crossX=broomGround(x,source.z)===floor,crossZ=broomGround(source.x,z)===floor
      const xSide=(crossX&&!crossZ)||(!crossZ&&Math.abs(dx)>Math.abs(dz))
      return {t:0,nx:xSide?-Math.sign(dx):0,ny:0,nz:xSide?0:-Math.sign(dz)}
    }
  }
  return hit
}
