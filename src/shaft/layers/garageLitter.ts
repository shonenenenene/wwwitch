import { cabin } from '../home.ts'
import { pivotPoint,repairShedSite as shed,shedFront,yardWalls } from '../repairYard.ts'
import { homeX,homeZ,starterFloor } from '../starter.ts'

export function clearDebrisSite(x:number,z:number,r=.14){
  if(Math.abs(x-homeX)<cabin.half+r && z>homeZ+cabin.front-r && z<homeZ+cabin.back+r)return false
  if(![[x,z],[x-r,z],[x+r,z],[x,z-r],[x,z+r]].every(([px,pz])=>starterFloor(px,pz)))return false
  return !yardWalls.some(([cx,cz,w,d,a=0])=>{
    const dx=x-cx,dz=z-cz,c=Math.cos(a),s=Math.sin(a)
    return Math.abs(dx*c-dz*s)<w*.5+r && Math.abs(dx*s+dz*c)<d*.5+r
  })
}
// Positions measured along the rotated garage, not global axes. Three of
// the pieces cross through the open doorway on separate, irregular drafts.
export const garageScraps=[
  {x:-.43,z:.64,size:.33,yaw:.61,color:0xdfa457},
  {x:-.67,z:1.04,size:.36,yaw:-.89,color:0xbe6450},
  {x:.49,z:1.75,size:.23,yaw:1.14,color:0x829fa2},
  {x:.87,z:1.29,size:.24,yaw:-.31,color:0x9b765b},
  {x:-.85,z:2.08,size:.17,yaw:2.1,color:0x917597},
  {x:.26,z:2.83,size:.22,yaw:.48,color:0xb6aea1},
  {x:-.59,z:2.62,size:.28,yaw:1.11,color:0x849183},
  {x:.64,z:.29,size:.37,yaw:1.93,color:0xcebc8a},
  {x:.34,z:.91,size:.25,yaw:1.12,color:0x98829a,arrival:[.20,-.94,8,2.4]},
  {x:-.63,z:1.47,size:.26,yaw:-.34,color:0x9ea798,arrival:[-.21,-1.34,18.3,3.8]},
  {x:.77,z:2.18,size:.23,yaw:.64,color:0xa27552,arrival:[.48,-1.07,30.2,3.4]},
] as const satisfies readonly {x:number;z:number;size:number;yaw:number;color:number;arrival?:readonly [number,number,number,number]}[]

export type GarageScrap=(typeof garageScraps)[number]
export function garageScrapAt(scrap:GarageScrap,time:number,still=false):readonly [number,number,number]{
  if(still || !('arrival' in scrap))return [...pivotPoint(shed,shed.x+scrap.x,shedFront+scrap.z),0]
  const [x,z,start,seconds]=scrap.arrival
  const p=Math.max(0,Math.min(1,(time-start)/seconds)),ease=p*p*(3-2*p)
  const flutter=Math.sin(p*Math.PI)
  return [...pivotPoint(shed,shed.x+x+(scrap.x-x)*ease+.065*Math.sin(p*14)*flutter,
    shedFront+z+(scrap.z-z)*ease),flutter]
}

// Height above the deck follows the as-built garage shell, grated mat, and
// doorstep. Litter physics can otherwise use the broad, simpler player slab.
const gcos=Math.cos(shed.yaw),gsin=Math.sin(shed.yaw)
export function garageScrapSurface(x:number,z:number){
  const u=(x-shed.x)*gcos-(z-shed.z)*gsin
  const v=(x-shed.x)*gsin+(z-shed.z)*gcos
  const depth=v+shed.depth*.5
  if(Math.abs(u)<.933&&Math.abs(v-.541)<.514)return .054
  if(Math.abs(u)<shed.width*.5 && depth>=0 && depth<shed.depth)return .0342
  if(Math.abs(u)<.927 && depth>-.667 && depth<-.198)return .0492
  if(Math.abs(u)<(shed.opening+.13)*.5&&depth<-.014&&depth>-1.53)return .0122
  return 0
}
