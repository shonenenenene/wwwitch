import { Vector3 } from 'three'
import { blowerJet, dampBlowerDeflection, jetExposure } from './blowerAir.ts'
import { blowerObstructed, type AirflowTarget } from './broomCollision.ts'
import { seatArmOffset, seatPivot, yardTree, type Pivot } from './repairYard.ts'
import { deckHeight } from './starter.ts'
import type { BroomState } from './yardSweeping.ts'

type Sample=readonly [number,number,number]
const foliageSamples:Sample[]=[[-.62,1.4,.22],[-.60,1.96,.21],[-.33,2.50,.11],[.20,1.68,.37],[.40,2.17,.23],[.59,1.95,-.2],[.02,2.34,-.41]]
const tarpSamples:Sample[]=[[-1.40,2.02,.04],[-1.44,2.40,-.43],[-1.44,2.17,.37],[-.83,2.84,-.73],[-.48,2.86,-.73],[.25,2.97,-.72],[.08,3.21,.38]]
const scarfSamples:Sample[]=[[-seatArmOffset+.45,.30,.445],[-seatArmOffset+.56,.20,.445],[-seatArmOffset+.32,.37,.45]]
const engineerSamples:Sample[]=[[-.30,.64,.50],[.30,.63,.54],[-.31,.86,.49],[.30,.85,.53],[0,1.03,.49],[0,.49,.59]]

export function makeYardAirflow(){
  // Channels are local to the moving mesh, not fixed in the world: the same
  // push is correct when the cart turns. No vertices are uploaded per frame.
  const foliage=new Vector3(),tarp=new Vector3(),scarf=new Vector3(),engineer=new Vector3()
  let previous=-Infinity
  return {foliage,tarp,scarf,engineer,update(time:number,reduced:boolean,state?:BroomState,cart:Pivot=yardTree){
    const dt=Math.max(0,Math.min(.075,time-previous));previous=time
    const nozzle=!reduced&&state?blowerJet(state):null
    const jet=nozzle&&state?.airJet&&blowerObstructed({x:state.x,y:state.y+1.62,z:state.z},nozzle.origin,cart) ? null : nozzle
    function update(out:Vector3,samples:Sample[],p:Pivot,target:AirflowTarget,gain=1){
      let power=0,c=1,s=0
      if(jet){
        c=Math.cos(p.yaw);s=Math.sin(p.yaw)
        for(const [u,y,v] of samples)power=Math.max(power,jetExposure(jet,p.x+u*c+v*s,deckHeight+y,p.z-u*s+v*c,cart,target))
      }
      power*=gain
      const d=jet?.direction
      // Thin free ends lift slightly when air deflects off the surface.
      dampBlowerDeflection(out,power*(d?d.x*c-d.z*s:0),power*(d?.y??0),power*(d?d.x*s+d.z*c:0),dt,reduced)
    }
    update(foliage,foliageSamples,cart,'bonsai',1.72)
    update(tarp,tarpSamples,cart,'bonsai',1.83)
    update(scarf,scarfSamples,seatPivot,'scarf')
    update(engineer,engineerSamples,seatPivot,'engineer',1.72)
  }}
}
