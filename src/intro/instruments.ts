import { flightDuration, lifeTarget, orbitAngle, type droneView } from './flight.ts'
import { deckHeight } from '../shaft/starter.ts'

const unit=(n:number)=>Math.max(0,Math.min(1,n))
const key='wwwitch-deployed'

export function readDeployed(storage?:Pick<Storage,'getItem'>){
  try{return (storage??globalThis.localStorage)?.getItem(key)==='1'}catch{return false}
}
export function rememberDeployment(storage?:Pick<Storage,'setItem'>){
  try{(storage??globalThis.localStorage)?.setItem(key,'1')}catch{/* current session still remembers */}
}

export function clearDeployment(storage?:Pick<Storage,'removeItem'>){
  try{(storage??globalThis.localStorage)?.removeItem(key)}catch{/* reset in memory still works */}
}

export function sightClosure(t:number){
  const u=unit(t/.25)
  return (1-u*u*(3-2*u))
}

// The gimbal eases onto the signal during acquisition; the optical reticle below
// projects the subject itself, independently of where the camera points.
export function aimCorrection(seconds:number,reduced:boolean,landing:number){
  if(reduced || landing>=.44)return 0
  const u=unit(seconds/flightDuration)
  return .022*(1-u*u*(3-2*u))
}

export function droneReadings(seconds:number,v:ReturnType<typeof droneView>){
  const a=orbitAngle(seconds)
  // Orbit tangent (+X, -Z is north), not the yaw of the inward-facing gimbal.
  const degrees=(Math.round(Math.atan2(Math.cos(a),Math.sin(a))*180/Math.PI)+360)%360
  const range=Math.hypot(v.x-lifeTarget.x,v.y-lifeTarget.y,v.z-lifeTarget.z)
  const acquisition=v.found?1:.27+.73*unit(seconds/flightDuration)
  const gain=1/(1+(range/39)**2)
  return {altitude:(v.y-deckHeight).toFixed(1),heading:String(degrees).padStart(3,'0'),
    signal:String(Math.round(100*gain*acquisition*(1-v.blackout)))}
}

// Cache child nodes for the current overlay. It can remount when closing a dossier
// or when changing locale; avoid querying three nodes on every animation frame.
export function createInstrumentFeed(){
  let current:HTMLElement|null=null,elapsed=0
  let fields:(HTMLElement|null)[]=[]
  return (root:HTMLElement|null,dt:number,seconds:number,view:ReturnType<typeof droneView>)=>{
    if(!root){current=null;return}
    elapsed+=dt
    if(current!==root){current=root;fields=['altitude','heading','signal'].map(id=>root.querySelector('[data-readout="'+id+'"]'))}
    else if(elapsed<1/7 && view.blackout<1)return
    elapsed=0
    const values=droneReadings(seconds,view)
    root.style.setProperty('--bearing',Number(values.heading)+'deg')
    root.style.setProperty('--strength',values.signal+'%')
    ;[values.altitude,values.heading,values.signal].forEach((value,i)=>{
      const node=fields[i];if(node && node.textContent!==value)node.textContent=value
    })
  }
}
