import type { XYZ } from './batch.ts'
import { deckHeight, homeX, islandRadius } from './starter.ts'
import { towerService, towerWorld, towerYaw } from './layers/transmissionTower.ts'

const treads=51, half=.81, bottom=towerService.y
// The same upper entry now reaches a full service level between the tower legs.
export const [landing,,landZ]=towerWorld([towerService.x+1.23,bottom,towerService.z])
const gateAngle=Math.atan2(9.29,18.14-homeX)
const opening=Math.asin(1.30/islandRadius)
const gateEnd=(a:number):[number,number]=>[homeX+Math.cos(a)*islandRadius,Math.sin(a)*islandRadius]
export const serviceGateEnds=[gateEnd(gateAngle-opening),gateEnd(gateAngle+opening)] as const
const [[aX,aZ],[bX,bZ]]=serviceGateEnds
const x=(aX+bX)/2,z=(aZ+bZ)/2
const swing=177*Math.PI/180
const gateDx=bX-aX,gateDz=bZ-aZ
// A single full leaf rests outside the circular perimeter rail, clear of the stair sightline and floor.
export const gateLeaf={
  hinge:[aX+gateDx*.035,aZ+gateDz*.035] as const,
  run:[gateDx*Math.cos(swing)+gateDz*Math.sin(swing),-gateDx*Math.sin(swing)+gateDz*Math.cos(swing)] as const,
  length:.922,
}
export const stairYaw=Math.atan2(landing-x,landZ-z)
const c=Math.cos(stairYaw),s=Math.sin(stairYaw)
const axis=[-s,-c] as const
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
export const descent={x,z,bottom,treads,run,axis,half}

export const apron={right:-2.50,left:15.46,front:-1.35,back:14.25}
export function servicePoint(v:number,h:number,d:number):XYZ {
  return towerWorld([towerService.x+1.23+v,bottom+h,towerService.z+d])
}
const site=(v:number,d:number,yaw:number)=>{
  const [x,y,z]=servicePoint(v,0,d)
  return {x,y,z,yaw}
}
const [pv,pd]=[10.68,13.3]
export const panelSite=site(pv,pd,towerYaw+Math.PI)
const panelCos=Math.cos(panelSite.yaw), panelSin=Math.sin(panelSite.yaw)
export function servicePanelPoint(v:number,h:number,d:number):XYZ {
  return [panelSite.x+v*panelCos+d*panelSin,bottom+h,panelSite.z-v*panelSin+d*panelCos]
}
const [dv,dd]=[14.03,13.07]
export const dollSite=site(dv,dd,towerYaw-2.27)
const kneeV=dv+.29*Math.sin(dollSite.yaw-towerYaw),kneeD=dd+.29*Math.cos(dollSite.yaw-towerYaw)
const [lv,ld]=[6.48,6.45]
export const lanternSite=site(lv,ld,towerYaw+.25)
const co=Math.cos(towerYaw),si=Math.sin(towerYaw)
const stairDepth=axis[0]*si+axis[1]*co
const stairAcross=axis[0]*co-axis[1]*si
const portalMid=apron.front/stairDepth*stairAcross
const openingHalf=(half+.08)/Math.abs(stairDepth)
export const apronPortal={lo:portalMid-openingHalf,hi:portalMid+openingHalf}
export const serviceMaxZ=servicePoint(apron.right,0,apron.back)[2]
const minX=servicePoint(apron.right,0,apron.front)[0]-1,maxX=servicePoint(apron.left,0,apron.back)[0]+1
const limit=.23
export function serviceFloorHeight(x:number,z:number):number|null {
  if(z<7.6 || z>serviceMaxZ || x<Math.min(16,minX) || x>maxX)return null
  const dx=x-landing,dz=z-landZ
  const u=dx*axis[0]+dz*axis[1],v=dx*c-dz*s
  if(Math.abs(v)<=half-limit && u>=-.55 && u<=run+3){
    if(u<=0)return bottom
    if(u>=run)return deckHeight
    return bottom+u/run*(deckHeight-bottom)
  }
  const a=dx*co-dz*si,b=dx*si+dz*co
  if(a<apron.right+limit || a>apron.left-limit || b>apron.back-limit || b<apron.front+limit)return null
  // The stair strings still meet the edge guard. You cannot slip down between both.
  if(u>.16 && u<2.1 && Math.abs(v)<half+limit)return null
  const px=x-panelSite.x,pz=z-panelSite.z
  const panelV=px*panelCos-pz*panelSin,panelD=px*panelSin+pz*panelCos
  if(Math.abs(panelV)<.59 && Math.abs(panelD)<.405)return null
  if(Math.hypot(a-dv,b-dd)<.49 || Math.hypot(a-kneeV,b-kneeD)<.47 || Math.hypot(a-lv,b-ld)<.43)return null
  return bottom
}
export function nearServicePanel(p:{x:number;y:number;z:number}){
  // You operate the switch from the face, not through the cabinet or from the stairs above.
  const dx=p.x-panelSite.x,dz=p.z-panelSite.z
  return Math.abs(p.y-panelSite.y)<1.02 && dx*panelSin+dz*panelCos>.25 && Math.hypot(dx,dz)<1.58
}
