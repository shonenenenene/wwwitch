import { neutral, reset, type Input, type Player } from './motion.ts'
import { finalLantern, smooth } from './route.ts'
import { dollSite, lanternSite } from './serviceWalk.ts'

export { finalLantern }

export function nearFinalLantern(p:Player,reachBonus=0){
  return p.grounded && p.liftProgress===1 && Math.abs(p.y-finalLantern.y)<.55 &&
    Math.hypot(p.x-finalLantern.x,p.z-finalLantern.z)<2.68+reachBonus
}

// Arrive on the approach side. Both the lantern and the doll lie ahead,
// but the player is clear of the lantern base and the service switch.
const dx=dollSite.x-lanternSite.x,dz=dollSite.z-lanternSite.z,len=Math.hypot(dx,dz)
const arrival={x:lanternSite.x-2.1*dx/len,y:lanternSite.y,z:lanternSite.z-2.1*dz/len}
export function placeAtTower(p:Player,input:Input){
  Object.assign(p,arrival)
  Object.assign(input,neutral(),{yaw:Math.atan2(-dx,-dz),pitch:-.14,waterBoost:false})
}
export function returnToTower(p:Player,input:Input,reachBonus=0){
  if(!nearFinalLantern(p,reachBonus))return false
  const {cart,broom,serviceLamp}=p
  reset(p,input,0)
  Object.assign(p,{cart,broom,serviceLamp})
  placeAtTower(p,input)
  return true
}

export function createLanternTravel(){
  type Phase='idle'|'darken'|'cover'|'settle'|'reveal'
  let phase:Phase='idle', elapsed=0
  function enter(next:Phase){
    phase=next
    elapsed=0
  }
  return {
    get active(){return phase!=='idle'},
    start(){
      if(phase!=='idle')return false
      enter('darken')
      return true
    },
    cancel(){enter('idle')},
    frame(dt:number){
      if(phase==='idle')return null
      elapsed+=dt
      let opacity=1, relocate=false, finished=false
      if(phase==='darken'){
        opacity=smooth(0,.29,elapsed)
        if(opacity===1)enter('cover')
      } else if(phase==='cover'){
        // At least one frame is already completely black before the camera moves.
        relocate=true
        enter('settle')
      } else if(phase==='settle'){
        if(elapsed>=.075)enter('reveal')
      } else {
        opacity=1-smooth(0,.36,elapsed)
        if(opacity===0){enter('idle');finished=true}
      }
      return {opacity,relocate,finished}
    },
  }
}
