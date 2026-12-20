import type { XYZ } from './batch.ts'
import { deckHeight, homeX, islandRadius } from './starter.ts'
import { towerService, towerWorld, towerYaw } from './layers/transmissionTower.ts'

const treads=51, half=1.10, bottom=towerService.y
export const apron={right:-2.50,left:15.46,front:-1.35,back:14.25}
export const apronRailInset=.055, serviceRimInset=.114
export const [apronX,,apronZ]=towerWorld([towerService.x+1.23,bottom,towerService.z])
const gateAngle=Math.atan2(9.29,18.14-homeX)
const opening=Math.asin(1.60/islandRadius)
const gateEnd=(a:number):[number,number]=>[homeX+Math.cos(a)*islandRadius,Math.sin(a)*islandRadius]
export const serviceGateEnds=[gateEnd(gateAngle-opening),gateEnd(gateAngle+opening)] as const
const [[aX,aZ],[bX,bZ]]=serviceGateEnds
const x=(aX+bX)/2,z=(aZ+bZ)/2
export const stairYaw=Math.atan2(apronX-x,apronZ-z)
const c=Math.cos(stairYaw),s=Math.sin(stairYaw)
const axis=[-s,-c] as const
const co=Math.cos(towerYaw),si=Math.sin(towerYaw)
const stairDepth=axis[0]*si+axis[1]*co
const stairAcross=axis[0]*co-axis[1]*si
const toApron=(v:number)=>(apron.front-v*stairAcross)/stairDepth
// Move the entire flight beyond the front edge; a short level plate fills
// the oblique joint instead of starting the first risers over the deck.
const footShift=Math.max(toApron(half+.04),toApron(-half-.04))+.30
export const landing=apronX+footShift*axis[0],landZ=apronZ+footShift*axis[1]
export const footEnd=(v:number)=>toApron(v)-footShift
export function descentPoint(u:number,y:number,v:number):XYZ {
  return [landing+u*axis[0]+v*c,y,landZ+u*axis[1]-v*s]
}

function toDeck(v:number) {
  const x=landing+v*c-homeX,z=landZ-v*s
  const forward=x*s+z*c, across=x*c-z*s
  return forward-Math.sqrt(islandRadius**2-across*across)
}
// Leave space for a square concrete landing where the flight meets the curved rim.
const run=Math.min(toDeck(half),toDeck(-half))-.78
// Where the diagonal gate chord meets each side of the upper sill. The island
// deck is cut on this chord, not perpendicular to the stair's centreline.
const rimScale=1+serviceRimInset/islandRadius
const rimU=(x:number,z:number)=>((x-homeX)*rimScale+homeX-landing)*axis[0]+(z*rimScale-landZ)*axis[1]
const rimV=(x:number,z:number)=>((x-homeX)*rimScale+homeX-landing)*c-(z*rimScale-landZ)*s
const au=rimU(aX,aZ), av=rimV(aX,aZ), bu=rimU(bX,bZ), bv=rimV(bX,bZ)
export const sillEnd=(v:number)=>au+(bu-au)*(v-av)/(bv-av)
export const descent={x,z,bottom,treads,run,axis,half}

export function servicePoint(v:number,h:number,d:number):XYZ {
  return towerWorld([towerService.x+1.23+v,bottom+h,towerService.z+d])
}
const site=(v:number,d:number,yaw:number)=>{
  const [x,y,z]=servicePoint(v,0,d)
  return {x,y,z,yaw}
}
const [pv,pd]=[7.25,13.3]
export const panelSite=site(pv,pd,towerYaw+Math.PI)
const panelCos=Math.cos(panelSite.yaw), panelSin=Math.sin(panelSite.yaw)
export function servicePanelPoint(v:number,h:number,d:number):XYZ {
  return [panelSite.x+v*panelCos+d*panelSin,bottom+h,panelSite.z-v*panelSin+d*panelCos]
}
const [dv,dd]=[14.03,13.07]
export const dollSite=site(dv,dd,towerYaw-2.27)
export function nearDoll(p:{x:number;y:number;z:number},radius=1.85){
  return Math.abs(p.y-dollSite.y)<1 && Math.hypot(p.x-dollSite.x,p.z-dollSite.z)<radius
}
export function relayAvailable(phase:string){
  return phase==='life'||phase==='search'||phase==='fault'||phase==='relay'
}
const dc=Math.cos(dollSite.yaw),ds=Math.sin(dollSite.yaw)
export const dollLampSite={x:dollSite.x-.98*dc+.26*ds,y:bottom,z:dollSite.z+.98*ds+.26*dc}
export const dollRadioSite={x:dollSite.x+.57*dc-.061*ds,y:bottom+.55,z:dollSite.z-.57*ds-.061*dc,yaw:dollSite.yaw}
const kneeV=dv+.29*Math.sin(dollSite.yaw-towerYaw),kneeD=dd+.29*Math.cos(dollSite.yaw-towerYaw)
const [lv,ld]=[6.48,6.45]
export const lanternSite=site(lv,ld,towerYaw+.25)
const portalMid=(apron.front+apronRailInset)/stairDepth*stairAcross
const openingHalf=(half+.08)/Math.abs(stairDepth)
export const apronPortal={lo:portalMid-openingHalf,hi:portalMid+openingHalf}
export const serviceMaxZ=servicePoint(apron.right,0,apron.back)[2]
const minX=servicePoint(apron.right,0,apron.front)[0]-1,maxX=servicePoint(apron.left,0,apron.back)[0]+1
const limit=.23, clearHalf=half-.28 // radius of the player + inset handrail/post
const nearStair=(x:number,z:number)=>z>=Math.min(aZ,bZ)-1.5 && z<=serviceMaxZ && x>=Math.min(16,minX) && x<=maxX
// World X/Z sliding is not tangent to the diagonal rails. Preserve the uphill
// component while limiting lateral input, even while the player is airborne.
export function slideOnFlight(px:number,pz:number,x:number,z:number):[number,number]|null {
  if(!nearStair(x,z))return null
  const dx=x-landing,dz=z-landZ,u=dx*axis[0]+dz*axis[1],v=dx*c-dz*s
  const edge=Math.sign(v)*clearHalf
  if(u<footEnd(edge) || u>run || Math.abs(v)<=clearHalf)return null
  const du=(px-landing)*axis[0]+(pz-landZ)*axis[1], priorV=(px-landing)*c-(pz-landZ)*s
  if(du<footEnd(priorV) || du>run || Math.abs(priorV)>clearHalf+1e-7)return null
  return [landing+u*axis[0]+edge*c,landZ+u*axis[1]-edge*s]
}
export function serviceFloorHeight(x:number,z:number):number|null {
  if(!nearStair(x,z))return null
  const dx=x-landing,dz=z-landZ
  const u=dx*axis[0]+dz*axis[1],v=dx*c-dz*s
  if(Math.abs(v)<=clearHalf+1e-7 && u>=footEnd(v)-.31 && u<=sillEnd(v)+.55){
    if(u<=0)return bottom
    if(u>=run)return deckHeight
    return bottom+u/run*(deckHeight-bottom)
  }
  const floorX=x-apronX,floorZ=z-apronZ
  const a=floorX*co-floorZ*si,b=floorX*si+floorZ*co
  if(a<apron.right+limit || a>apron.left-limit || b>apron.back-limit || b<apron.front+limit)return null
  const px=x-panelSite.x,pz=z-panelSite.z
  const panelV=px*panelCos-pz*panelSin,panelD=px*panelSin+pz*panelCos
  if(Math.abs(panelV)<.89 && Math.abs(panelD)<.56)return null
  const rx=x-dollRadioSite.x,rz=z-dollRadioSite.z
  if(Math.abs(rx*dc-rz*ds-.12)<.29 && Math.abs(rx*ds+rz*dc+.143)<.24)return null
  if(Math.hypot(a-dv,b-dd)<.49 || Math.hypot(a-kneeV,b-kneeD)<.47 || Math.hypot(a-lv,b-ld)<.43)return null
  return bottom
}
export function nearServicePanel(p:{x:number;y:number;z:number},reachBonus=0){
  // You operate the switch from the face, not through the cabinet or from the stairs above.
  const dx=p.x-panelSite.x,dz=p.z-panelSite.z
  return Math.abs(p.y-panelSite.y)<1.02 && dx*panelSin+dz*panelCos>.25 && Math.hypot(dx,dz)<1.83+reachBonus
}
