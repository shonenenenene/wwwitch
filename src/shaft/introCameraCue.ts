import {Euler,Matrix4,Quaternion,Vector3,type PerspectiveCamera} from 'three'
import {yardProps} from './repairYard.ts'
import {cabin,desk} from './home.ts'
import {deckHeight,homeX,homeZ} from './starter.ts'
import {inCabin} from './introQuest.ts'
import {lanternSite} from './serviceWalk.ts'
import type {InspectionView} from './bonsaiInspection.ts'
import {towerFeedBrackets,towerFeeds} from './layers/transmissionTower.ts'

const spark=new Vector3(...towerFeedBrackets[1])
const cable=new Vector3(...towerFeeds[1])
const [cabinetX,cabinetZ,cabinetWidth]=yardProps.cabinet
export const cabinetTarget=new Vector3(cabinetX+cabinetWidth*.51,1.71,cabinetZ)
export const feederTarget=spark.clone().lerp(cable,.36)
const ease=(t:number)=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)}

// Turn the actual heading so the player keeps the view when control resumes.
// Aim between the monitor and ceiling light inside, at the doorway outside.
export function turnToGridTrip(look:{yaw:number;pitch:number},player:{x:number;y:number;z:number},previous:number,age:number,reduced:boolean){
  const duration=reduced?1.32:.72
  const before=ease(previous/duration)
  if(before>=1||age<=previous)return
  const amount=(ease(age/duration)-before)/(1-before)
  const inside=inCabin(player)
  const dx=player.x-homeX-(inside?desk.x-.23:0)
  const dz=player.z-homeZ-(inside?desk.z+.46:cabin.front)
  const yaw=Math.atan2(dx,dz)-look.yaw
  const pitch=Math.atan2(deckHeight+1.94-(player.y+1.7),Math.max(.55,Math.hypot(dx,dz)))
  look.yaw+=Math.atan2(Math.sin(yaw),Math.cos(yaw))*amount
  look.pitch+=(pitch-look.pitch)*amount
}

export function feederWeight(age:number,duration:number) {
  return ease(age/.67)*ease((duration-age)/.78)
}

export function createFeederLook(){
  const m=new Matrix4(), q=new Quaternion(), target=new Vector3()
  return (camera:PerspectiveCamera,age:number,duration:number,fov:number)=>{
    const amount=feederWeight(age,duration)
    if(!amount)return fov
    const pan=ease((age-1.10)/1.22)
    target.lerpVectors(cabinetTarget,feederTarget,pan)
    m.lookAt(camera.position,target,camera.up)
    camera.quaternion.slerp(q.setFromRotationMatrix(m),amount)
    return fov+(63-18*pan-fov)*amount
  }
}

// A gentle blackout hides the long jump between the facade and the actual
// robot. The feet, listener, and manual heading remain where they were.
export function gridReturn(age:number,duration:number,reduced:boolean):{picture:'trailer'|'player';shade:number}{
  if(reduced)return {picture:'player',shade:0}
  if(age<.58)return {picture:age<.265?'player':'trailer',shade:ease(age/.23)*ease((.58-age)/.29)}
  const left=duration-age
  const shade=ease((.98-left)/.54)*ease(left/.36)
  return {picture:left>.375?'trailer':'player',shade}
}

const lanternTarget=new Vector3(lanternSite.x,lanternSite.y+1.10,lanternSite.z)
export function createServiceLanternLook(){
  const m=new Matrix4(),q=new Quaternion(),off=new Quaternion(),euler=new Euler(0,0,0,'YXZ')
  let amount=0,yaw=0,pitch=0
  return {
    get amount(){return amount},
    reset(){amount=yaw=pitch=0},
    frame(camera:PerspectiveCamera,dt:number,open:boolean,reduced:boolean,fov:number,view:InspectionView){
      amount=reduced?Number(open):Math.max(0,Math.min(1,amount+(open?1:-1)*dt*2.9))
      if(!amount){yaw=pitch=0;return fov}
      if(open){const response=reduced?1:1-Math.exp(-dt*20);yaw+=(view.yaw-yaw)*response;pitch+=(view.pitch-pitch)*response}
      const mix=ease(amount)
      m.lookAt(camera.position,lanternTarget,camera.up)
      off.setFromEuler(euler.set(pitch,yaw,0,'YXZ'))
      camera.quaternion.slerp(q.setFromRotationMatrix(m).multiply(off),mix)
      return fov+(Math.min(fov,62)-fov)*mix
    },
  }
}
