import type { Input, Player } from '../shaft/motion.ts'
import { pivotPoint, yardTree, repairShedSite as shed, shedFront } from '../shaft/repairYard.ts'
import { deckHeight, homeX, homeZ } from '../shaft/starter.ts'
import { cabin } from '../shaft/home.ts'

// Acquisition time is independent of the continuous orbit and never gates deployment.
export const flightDuration = 1.15
export const orbitPeriod = 39
const release=.53, touchdown=1.75
export const landingDuration = touchdown+.52
const tau=2*Math.PI
export const orbitAngle=(seconds:number)=>-1.24+(seconds%orbitPeriod)*tau/orbitPeriod
const clamp=(t:number)=>Math.max(0,Math.min(1,t))
function ease(a:number,b:number,t:number){
  const u=clamp((t-a)/(b-a))
  return u*u*(3-2*u)
}
const [cx,cz]=pivotPoint(yardTree,yardTree.x-.19,yardTree.z+.05)
export const lifeTarget={x:cx,y:deckHeight+2.01,z:cz}
const [jx,jz]=pivotPoint(shed,shed.x+1.691,shedFront-.18)
export const jacketTarget={x:jx,y:deckHeight+1.32,z:jz}
const dropX=homeX+1.25, dropZ=-9.15, eye=deckHeight+1.7
const dropDepth=dropZ-(homeZ+cabin.front)
const dropYaw=Math.atan2(dropX-homeX,dropDepth)
const dropHeight=7.95
export const deploymentCloud={
  x:dropX,y:deckHeight+7.25,z:dropZ+2.7,
  radiusX:13,radiusY:2.2,radiusZ:14,
}

// The live session uses this apron. DEV locations and the independent showcase
// tour deliberately retain their own anchors.
export function placeAtDeployment(p:Player,input:Input){
  Object.assign(p,{x:dropX,y:deckHeight,z:dropZ,vx:0,vy:0,vz:0,grounded:true,falling:false,travel:0,grace:.09})
  Object.assign(input,{yaw:dropYaw,pitch:0,jump:false})
}

export function droneView(seconds:number,portrait:boolean,reduced=false,landing=0,aspect=portrait ? .46 : 1.78){
  // Begin on the clear side of the overhead feed, not with a cable across the canopy.
  const angle=orbitAngle(reduced?0:seconds)
  const t=clamp(landing/landingDuration)*landingDuration
  // A full-black plateau is longer than two capped frame steps on either side
  // of the camera cut; a slow phone never leaks the switch between cameras.
  const blackout=ease(0,.22,t)*(1-ease(.66,.93,t))
  const found=reduced || seconds>=flightDuration
  if(t<.44){
    // Keep the garage facade in view. Stay inside the overhead walkway in portrait.
    const radius=portrait ? 1 : 2.15
    const x=homeX+radius*Math.sin(angle)
    const z=(portrait ? -12.5 : -15)+radius*Math.cos(angle)
    const y=deckHeight+10.15+.88*Math.cos(angle-.4)+.26*Math.sin(2*angle)
    const yawTo=(p:typeof lifeTarget)=>Math.atan2(x-p.x,z-p.z)
    const pitchTo=(p:typeof lifeTarget)=>Math.atan2(p.y-y,Math.hypot(x-p.x,z-p.z))
    const yaw=yawTo(lifeTarget)+Math.atan2(Math.sin(yawTo(jacketTarget)-yawTo(lifeTarget)),
      Math.cos(yawTo(jacketTarget)-yawTo(lifeTarget)))/2
    return {x,y,z,yaw,pitch:(pitchTo(lifeTarget)+pitchTo(jacketTarget))/2-(portrait ? 0 : .08),
      fov:Math.max(49, 2*Math.atan((portrait ? .69 : .76)/aspect)*180/Math.PI),found,blackout,mist:0}
  }
  const fall=clamp((t-release)/(touchdown-release))
  // A short, accelerating drop from drone height, without a second high approach.
  const drop=dropHeight*fall*fall
  const impact=clamp((t-touchdown)/.45)
  const compression=Math.sin(Math.PI*impact)**2
  const y=eye+dropHeight-drop-.145*compression
  const bottom=deploymentCloud.y-deploymentCloud.radiusY
  const mist=reduced ? 0 : .54*ease(bottom-.65,bottom+.65,y)*ease(.44,.9,t)
  // Look down enough to read the landing spot without losing the cabin offscreen.
  const pitch=-1.02*(1-ease(1.025,touchdown-.1,t))-.026*compression
  return {x:dropX,y,z:dropZ,yaw:dropYaw,pitch,
    fov:74+1.8*compression,found,blackout,mist}
}
