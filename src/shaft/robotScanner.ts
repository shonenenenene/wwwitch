import type { Vector3, PerspectiveCamera } from 'three'
import { cabin, homeWalls } from './home.ts'
import { computerX } from './cabin/electronics.ts'
import { receiver, repairShedSite, yardProps, yardTree, yardWalls, wasteBins } from './repairYard.ts'
import { deckHeight as floor, homeX, homeZ } from './starter.ts'
import { dollSite, relayAvailable, lanternSite, panelSite, servicePanelPoint } from './serviceWalk.ts'
import { finalLantern, lift } from './route.ts'
import { kitTable, landingEnd } from './liftLanding.ts'
import type { Player } from './motion.ts'
import { facesInteractionPoint, interactionReachBonus, type InteractionAim, type InteractionInput } from './interactionAim.ts'
import { broomTarget,broomRacks,carriesBlower,nearestBroom } from './yardSweeping.ts'
import {gridOnline,questYardAction,type IntroQuest} from './introQuest.ts'
import type { yardAction } from './yardActions.ts'

export const scannerIds={
  tree:'01',entrance:'02',upperPanel:'03',pylonPanel:'04',serviceLantern:'05',
  desk:'06',radio:'07',takeBroom:'08',flareBag:'09',returnLantern:'10',doll:'11',
} as const
type Id=keyof typeof scannerIds
export type ScanFrame={id:Id;code:(typeof scannerIds)[Id];objective:boolean;x:number;y:number;w:number;h:number;strength:number}
type YardAction=ReturnType<typeof yardAction>
type Near=YardAction|'flareBag'
type Solid=readonly [number,number,number,number,number,number,number,number]
const solid=(x:number,y:number,z:number,w:number,h:number,d:number,a=0):Solid=>
  [x,y,z,w*.5,h*.5,d*.5,Math.cos(a),Math.sin(a)]
const [ux,uz,uw,ud]=yardProps.cabinet
const upperCabinet=solid(ux,floor+1.1,uz,uw,2.21,ud)
const lowerCabinet=solid(panelSite.x,panelSite.y+1.02,panelSite.z,1.44,2.04,.84,panelSite.yaw)
const doorZ=homeZ+cabin.front
// Reuse the collision footprint rather than raycasting thousands of decorative triangles.
const obstacles:Solid[]=[
  ...homeWalls.slice(0,8).map(([x,z,w,d])=>solid(homeX+x,floor+cabin.height/2,homeZ+z,w,cabin.height,d)),
  solid(homeX,floor+cabin.height,homeZ+(cabin.front+cabin.back)/2,2*cabin.half,.13,cabin.back-cabin.front),
  ...yardWalls.slice(0,7).map(([x,z,w,d,yaw])=>solid(x,floor+1.25,z,w,2.50,d,yaw)),
  solid(repairShedSite.x,floor+2.55,repairShedSite.z,repairShedSite.width,.16,repairShedSite.depth,repairShedSite.yaw),
  upperCabinet,lowerCabinet,
  ...[yardProps.board,...wasteBins].map(([x,z,w,d,yaw=0])=>
    solid(x,floor+(w<.3?1.35:.66),z,w,w<.3?2.3:1.32,d,yaw)),
]
type Eye = Pick<Vector3, 'x'|'y'|'z'>
let projection:Vector3|undefined
function intersects(s:Solid,eye:Eye,x:number,y:number,z:number){
  const [ox,oy,oz,hw,hh,hd,c,n]=s
  const ux=eye.x-ox,uz=eye.z-oz,dx=x-eye.x,dz=z-eye.z
  let lo=.0001,hi=.995
  for(let i=0;i<3;i++){
    const origin=i===0?ux*c-uz*n:i===1?eye.y-oy:ux*n+uz*c
    const delta=i===0?dx*c-dz*n:i===1?y-eye.y:dx*n+dz*c
    const half=i===0?hw:i===1?hh:hd
    if(Math.abs(delta)<1e-8){if(Math.abs(origin)>half)return false;continue}
    const a=(-half-origin)/delta,b=(half-origin)/delta
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
    if(lo>hi)return false
  }
  return true
}
const [px,py,pz]=servicePanelPoint(0,1.12,.19)
const monitor=[homeX+computerX,floor+1.28,homeZ-1.79] as const
const turntable=[receiver.world[0],floor+1.28,receiver.world[1]] as const
const serviceLamp=[
  lanternSite.x-.127*Math.cos(lanternSite.yaw),lanternSite.y+1.17,
  lanternSite.z+.127*Math.sin(lanternSite.yaw),
] as const
const lowerLanternFrame=[
  lanternSite.x+.066*Math.cos(lanternSite.yaw),lanternSite.y+.99,
  lanternSite.z-.066*Math.sin(lanternSite.yaw),
] as const
const blowerRackTarget=(x:number,z:number)=>[
  x-.10*Math.sin(repairShedSite.yaw),floor+.47,z-.10*Math.cos(repairShedSite.yaw),
] as const
const approachEye={x:0,y:0,z:0}
function obstructed(id:Id,eye:Eye,x:number,y:number,z:number){
  return obstacles.some(s=>(id!=='upperPanel'||s!==upperCabinet)&&
    (id!=='pylonPanel'||s!==lowerCabinet)&&intersects(s,eye,x,y,z))
}

export function aimedQuestYardAction(quest:IntroQuest,p:Player,aim:InteractionAim,mode:InteractionInput){
  const reach=interactionReachBonus(mode)
  if(p.broom.held && p.grounded && p.liftProgress===0 && visibleAction('takeBroom',p,aim,reach))return 'takeBroom'
  const nearby=questYardAction(quest,p,mode)
  // At the post the camera is above the target. On touch the button itself
  // selects it, and nearFinalLantern still checks the floor, feet and reach.
  if(nearby==='returnLantern' && mode==='touch')return nearby
  const item=aimedYardAction(nearby,p,aim,reach)
  return item ?? (carriesBlower(p.broom) ? broomTarget(p.broom,p.x,p.z,p.grounded,p.y) : null)
}

export function blowerWorldAction(quest:IntroQuest,p:Player,aim:InteractionAim,mode:InteractionInput){
  if(!carriesBlower(p.broom))return null
  const action=aimedQuestYardAction(quest,p,aim,mode)
  return action==='dropBroom'||action==='returnBroom' ? null : action
}

export function aimedYardAction(item:YardAction,p:Player,aim:InteractionAim,reachBonus=0):YardAction{
  const primary=visibleAction(item,p,aim,reachBonus)
  // A broom is movable: an inactive switch must not hide a broom dropped beside
  // it, nor should a broom on the floor steal a working screen at eye height.
  if((!p.broom.drop && !p.broom.spareDrop) || p.broom.held || p.cart.held || item==='takeBroom' || (primary && aim.pitch>-.60))return primary
  return broomTarget(p.broom,p.x,p.z,p.grounded,p.y,reachBonus)==='takeBroom'
    ? visibleAction('takeBroom',p,aim,reachBonus) ?? primary : primary
}
function visibleAction<T extends YardAction>(item:T,p:Player,aim:InteractionAim,reachBonus:number):T|null {
  // Dropping a held cart and sweeping are actions on the hand, not on a world target.
  if(!item || item==='rolling' || item==='dropBroom' || item==='returnBroom')return item
  if(item==='doll')return facesInteractionPoint(p,aim,dollSite.x,dollSite.y+1,dollSite.z,.62)?item:null
  const id:Id=item
  let point:readonly [number,number,number]
  switch(id){
    case 'desk':point=monitor;break
    case 'radio':point=turntable;break
    case 'tree':point=[p.cart.x,floor+1.46,p.cart.z];break
    case 'takeBroom':{
      const pick=nearestBroom(p.broom,p.x,p.z,p.y,reachBonus)
      if(!pick)return null
      point=pick.rack===1 && !pick.rest ? blowerRackTarget(pick.x,pick.z)
        : [pick.x,(pick.rest?.y??floor)+(pick.rack===1 ? .21 : pick.rest ? .11 : 1.02),pick.z]
      break
    }
    case 'upperPanel':point=[ux+uw*.5+.108,floor+1.15,uz];break
    case 'pylonPanel':point=[px,py,pz];break
    case 'serviceLantern':point=serviceLamp;break
    case 'returnLantern':point=[finalLantern.x,finalLantern.y+1.13,finalLantern.z];break
    default:return null
  }
  if(!facesInteractionPoint(p,aim,...point,id==='desk'?.56:.47))return null
  approachEye.x=p.x; approachEye.y=p.y+1.7; approachEye.z=p.z
  return obstructed(id,approachEye,...point)?null:item
}
// Only one physical object is tracked: focus/angle, usable distance and mission relevance
// beat pure proximity. Pixel extents come from its oriented volume rather than a fixed reticle.
export function pickScanTarget(camera:PerspectiveCamera,width:number,height:number,p:Player,layer:number,phase:string,near:Near,treeSeen=false):ScanFrame|null {
  if(near || !(width>0&&height>0))return null
  const scanPoint=projection ??= camera.position.clone()
  const eye=camera.position,online=gridOnline(phase)
  let selected:ScanFrame|null=null, best=Infinity
  function consider(id:Id,x:number,y:number,z:number,w:number,h:number,d:number,yaw:number,reach:number){
    const dist=Math.hypot(x-eye.x,y-eye.y,z-eye.z)
    if(dist>reach || dist<.32)return
    scanPoint.set(x,y,z).project(camera)
    if(scanPoint.z<0 || scanPoint.z>=1 || Math.abs(scanPoint.x)>.88 || Math.abs(scanPoint.y)>.83)return
    const centerX=(scanPoint.x*.5+.5)*width,centerY=(.5-scanPoint.y*.5)*height
    const ratio=dist/reach
    const objective=id==='pylonPanel'||id==='upperPanel'||id==='entrance'||id==='tree'||
      (id==='desk'&&(phase==='life'||phase==='search'||phase==='powered'))
    const score=Math.hypot(scanPoint.x,scanPoint.y)+ratio*.19-(objective?.17:0)
    if(score>=best || (layer===0&&obstructed(id,eye,x,y,z)))return
    const c=Math.cos(yaw),s=Math.sin(yaw)
    let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
    for(const a of [-w/2,w/2])for(const v of [-h/2,h/2])for(const n of [-d/2,d/2]){
      scanPoint.set(x+a*c+n*s,y+v,z-a*s+n*c).project(camera)
      if(scanPoint.z<0 || scanPoint.z>1)return
      const u=(scanPoint.x*.5+.5)*width,k=(.5-scanPoint.y*.5)*height
      l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,k);b=Math.max(b,k)
    }
    // On narrow phones large objectives can fill the frame well before reaching them.
    // Keep a bounded acquisition bracket around their actual projected centre.
    if(objective){
      const halfW=Math.min((r-l)/2,width*.34),halfH=Math.min((b-t)/2,height*.36)
      if(r-l>width*.68 || b-t>height*.72){
        l=centerX-halfW;r=centerX+halfW;t=centerY-halfH;b=centerY+halfH
      }
    }else if(r-l>width*.78 || b-t>height*.80)return
    const min=18,cx=(l+r)/2,cy=(t+b)/2
    l=Math.max(2,Math.min(l-3,cx-min/2));r=Math.min(width-2,Math.max(r+3,cx+min/2))
    t=Math.max(2,Math.min(t-3,cy-min/2));b=Math.min(height-2,Math.max(b+3,cy+min/2))
    if(r<=l||b<=t)return
    best=score
    selected={id,code:scannerIds[id],objective,x:Math.round(l),y:Math.round(t),w:Math.round(r)-Math.round(l),h:Math.round(b)-Math.round(t),strength:.71-.22*ratio}
  }
  if(layer===0){
    if(!p.broom.flight)for(let i=0;i<2;i++){
      if(p.broom.owned[i] || p.broom.lost[i] || (i===1&&p.broom.inShaft))continue
      const rest=i===p.broom.rack?p.broom.drop:p.broom.spareDrop
      const [x,z]=broomRacks[i]
      if(i===1){
        if(rest && Math.abs(eye.y-1.7-rest.y)<2.1)
          consider('takeBroom',rest.x,rest.y+.19,rest.z,.45,.38,.84,rest.yaw,9)
        if(!rest && eye.y>=floor-2)consider('takeBroom',...blowerRackTarget(x,z),.27,.86,.39,repairShedSite.yaw,9)
        continue
      }
      if(rest && Math.abs(eye.y-1.7-rest.y)<2.1)consider('takeBroom',rest.x,rest.y+.12,rest.z,.43,.24,1.26,rest.yaw,9)
      if(!rest && eye.y>=floor-2)consider('takeBroom',x,floor+.72,z-.15,.37,1.44,.32,0,9)
    }
    // No X-ray cue through the island from above; only acquire the lower switch on the descent.
    if(eye.y<floor-2){
      if(relayAvailable(phase)&&eye.y<floor-5&&(eye.x-px)*Math.sin(panelSite.yaw)+(eye.z-pz)*Math.cos(panelSite.yaw)>0){
        consider('pylonPanel',px,py,pz,1.39,1.65,.53,panelSite.yaw,23)
      }
      if(online && eye.y<floor-5){
        consider('serviceLantern',...lowerLanternFrame,.72,1.98,.59,lanternSite.yaw,13)
        consider('doll',dollSite.x+.14*Math.sin(dollSite.yaw),dollSite.y+.61,dollSite.z+.14*Math.cos(dollSite.yaw),
          .76,1.22,.89,dollSite.yaw,12)
      }
    }else{
      if((phase==='life'||phase==='computer') && !treeSeen && !p.cart.held)consider('tree',p.cart.x,floor+1.46,p.cart.z,yardTree.width,2.80,yardTree.depth,p.cart.yaw,18)
      if(phase==='search' && eye.z<doorZ-.23)consider('entrance',homeX,floor+1.13,doorZ-.052,cabin.door*2,2.12,.06,0,18)
      if(phase==='fault')consider('upperPanel',ux,floor+1.1,uz,uw+.10,2.2,ud+.03,0,18)
      if(online){
        consider('radio',turntable[0],floor+1.17,turntable[2],.54,.62,.56,repairShedSite.yaw,9)
        consider('desk',...monitor,.836,.513,.11,0,10)
      }
    }
  }else if(layer===1 && p.liftProgress===1 && -eye.z>lift.exit && -eye.z<landingEnd+1 && Math.abs(eye.x)<lift.width*.46){
    consider('flareBag',kitTable.x,lift.bottom+kitTable.height+.39,-kitTable.s,.78,.78,.55,kitTable.bagYaw,8)
  }else if(layer===3)consider('returnLantern',finalLantern.x,finalLantern.y+.99,finalLantern.z,.65,1.98,.65,finalLantern.yaw,14)
  return selected
}
