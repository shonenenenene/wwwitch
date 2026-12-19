import { Euler, Quaternion, Vector3, type Mesh, type BufferGeometry, type Camera, type PerspectiveCamera, type Material } from 'three'
import { sweptLitter } from './sweptLitter.ts'
import { deckHeight } from '../starter.ts'
import { aimStroke, broomBalance, broomGravity, broomHalfWidth, broomLength, broomRadius, broomStrokeSeconds, broomRacks, sweepEnd, sweepFront,
  sweepSide, sweepSpan, sweepStart, type BroomState, type BroomRest } from '../yardSweeping.ts'
import { broomGround } from '../broomCollision.ts'
import { repairShedSite } from '../repairYard.ts'
import type { Player, Input } from '../motion.ts'
import { sorghumBroom } from './sorghumBroom.ts'
import { broomViewDepth, yardBroomHands } from './yardBroomHand.ts'

const saturate=(t:number)=>Math.max(0,Math.min(1,t))
const smooth=(t:number)=>{t=saturate(t);return t*t*(3-2*t)}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

/** The two brooms share geometry. Only the active one uses first-person depth. */
export function yardBroomRuntime(material:Material, slots:number) {
  const brush=sorghumBroom(material),manipulator=yardBroomHands()
  const heldDepth={value:0}
  const straw=brush.children[0] as Mesh<BufferGeometry,Material>,flex=straw.morphTargetInfluences!
  broomViewDepth(straw.material,heldDepth)
  const pivot=new Vector3(),tipOffset=new Vector3(),viewRotation=new Quaternion(),handleAxis=new Vector3(0,1,0)
  const flightRotation=new Quaternion(), spinAxis=new Vector3(), launchOffset=new Vector3()
  const floorRotation=new Quaternion(),edge=new Vector3()
  brush.name='CourtBroom'
  const spare=brush.clone(),extra=spare.children[0] as Mesh<BufferGeometry,Material>
  extra.material=material
  spare.name='GarageBroom'
  const litter=sweptLitter(slots)
  const rackRotation=new Quaternion().setFromEuler(new Euler(-.21,.17,-.03,'YXZ'))
  // The garage jamb is rotated with the shed. Rest the grip just inside it,
  // not in it; the yard stand keeps its original steeper lean.
  const garageRackRotation=new Quaternion().setFromEuler(new Euler(-.089,repairShedSite.yaw,-.035,'YXZ'))
  function rack(index=0,model=brush){
    const [x,z]=broomRacks[index]
    model.position.set(x,.004,z);model.quaternion.copy(index===1?garageRackRotation:rackRotation)
  }
  rack();rack(1,spare)
  const releasePosition=new Vector3(),targetPosition=new Vector3()
  const releaseRotation=new Quaternion(),targetRotation=new Quaternion(),euler=new Euler()
  let current:BroomState|undefined,stroke=0,clock=0,strokeStart=-Infinity,contact=false,revision=0
  let previous=1,from=0,to=0,player:Player|undefined
  let lastDrop:BroomRest|null=null, dropTime=-Infinity, dropDuration=.32
  let wasHeld=false, launched=false, releaseAt=-Infinity, pickedAt=-Infinity, rackAt=-Infinity, chargedRelease=false
  function frame(state:BroomState,camera:Camera,time:number,active:boolean,reduced:boolean,owner?:Player,input?:Input){
    clock=time;player=owner
    flex[0]=flex[1]=0
    if(state!==current){
      current=state;stroke=state.strokes;strokeStart=-Infinity;previous=1
      straw.position.y=0
      lastDrop=state.drop;dropTime=-Infinity
      launchOffset.set(0,0,0);wasHeld=launched=chargedRelease=false;releaseAt=pickedAt=rackAt=-Infinity;manipulator.rig.visible=false
      litter.reset(time);revision++
    }
    if(litter.advance(time,owner?.cart))revision++
    spare.visible=!state.lost[1-state.rack]
    const rest=state.spareDrop
    extra.position.y=rest?.balanced?-broomBalance:0
    if(rest){
      spare.position.set(rest.x,rest.y-deckHeight+.032,rest.z)
      spare.rotation.set(Math.PI/2,rest.yaw,0,'YXZ')
    }else rack(1-state.rack,spare)
    if(state.strokes!==stroke){
      stroke=state.strokes;strokeStart=time;previous=0
    }
    const p=saturate((time-strokeStart)/broomStrokeSeconds),side=state.direction
    const charge=smooth(state.charge||0)
    if(owner && input && p<1 && active && state.held){
      if(owner.grounded)aimStroke(state,owner.x,owner.y,owner.z,input.yaw,input.pitch,owner.cart)
      else state.sweepAt=null
    }
    contact=active && state.held && !state.charge && state.sweepAt!==null &&
      previous<sweepEnd && p>=sweepStart
    from=sweepSide(previous,side);to=sweepSide(p,side)
    previous=p
    if(contact){revision++;litter.strike(state)}
    if(!state.held){
      strokeStart=-Infinity
      brush.visible=!state.lost[state.rack];heldDepth.value=0
      const flight=state.flight
      if(wasHeld){
        manipulator.release(camera)
        releaseAt=flight ? time-flight.age : time
        chargedRelease=!!flight
        releaseRotation.copy(brush.quaternion)
        if(flight && Number.isFinite(flight.vx)){
          // Short handoff eases the portrait view offset into the world trajectory.
          // It never alters collision, velocity or the eventual rest position.
          launchOffset.set(brush.position.x-flight.x+flight.vx*flight.age,
            brush.position.y+deckHeight-flight.y+flight.vy*flight.age+.5*broomGravity*flight.age*flight.age,
            brush.position.z-flight.z+flight.vz*flight.age)
          launchOffset.clampLength(0,1.35)
        }else launchOffset.set(0,0,0)
        if(!flight && !state.drop){rackAt=time;releasePosition.copy(brush.position)}
      }
      wasHeld=false
      const released=flight?.age??time-releaseAt
      if(!active || reduced || released>=.26)manipulator.rig.visible=false
      else manipulator.recoil(camera,released/.26,chargedRelease)
      if(flight){
        if(!launched && !chargedRelease)
          releaseRotation.setFromEuler(euler.set(-.34,flight.yaw-.22,-.48,'YXZ'))
        launched=true
        const handoff=reduced ? 1 : smooth(flight.age/.125)
        straw.position.y=-broomBalance*handoff
        brush.position.set(flight.x,flight.y-deckHeight,flight.z).addScaledVector(launchOffset,1-handoff)
        // End-over-end rotation around the balance point, with the whole
        // broom flattening out as it strikes the slab and loses momentum.
        spinAxis.set(1,0,0).applyQuaternion(releaseRotation)
        flightRotation.setFromAxisAngle(spinAxis,reduced?0:-flight.spin)
        brush.quaternion.multiplyQuaternions(flightRotation,releaseRotation)
        const floor=flight.support==null ? broomGround(flight.x,flight.z) : flight.support-broomRadius
        if(floor!=null){
          const height=flight.y-floor
          floorRotation.setFromEuler(euler.set(Math.PI/2,flight.yaw,0,'YXZ'))
          brush.quaternion.slerp(floorRotation,handoff*(1-smooth((height-.056)/.71)))
          const tilt=edge.set(0,1,0).applyQuaternion(brush.quaternion).y
          const rim=Math.abs(edge.set(1,0,0).applyQuaternion(brush.quaternion).y)
          const low=Math.max(broomBalance*tilt+broomHalfWidth*rim,(broomBalance-broomLength)*tilt)+.032
          brush.position.y=Math.max(brush.position.y,floor-deckHeight+low*handoff)
        }
        return
      }
      const drop=state.drop
      if(!drop){
        lastDrop=null;launched=false;straw.position.y=0;rack(state.rack)
        const returning=reduced ? 1 : saturate((time-rackAt)/.23)
        if(returning<1){
          brush.position.lerp(releasePosition,1-smooth(returning))
          brush.quaternion.slerp(releaseRotation,1-smooth(returning))
        }
        return
      }
      if(lastDrop!==drop){
        lastDrop=drop;dropTime=time;dropDuration=launched ? .21 : .32;launched=false
        releasePosition.copy(brush.position);releaseRotation.copy(brush.quaternion)
      }
      straw.position.y=drop.balanced?-broomBalance:0
      const t=reduced ? 1 : saturate((time-dropTime)/dropDuration)
      // The tip lands at the selected point; the grip falls towards the player, not through the next wall.
      targetPosition.set(drop.x,drop.y-deckHeight+.032,drop.z)
      targetRotation.setFromEuler(euler.set(Math.PI/2,drop.yaw,0,'YXZ'))
      const k=smooth(t)
      brush.position.copy(releasePosition).lerp(targetPosition,k)
      brush.position.y+=(dropDuration>.2 ? .105 : .009)*Math.sin(t*Math.PI)
      brush.quaternion.slerpQuaternions(releaseRotation,targetRotation,k)
      return
    }
    lastDrop=null;launched=false;rackAt=-Infinity;straw.position.y=0
    brush.visible=active;heldDepth.value=Number(active)
    if(!active){wasHeld=false;manipulator.rig.visible=false;return}
    if(!wasHeld)pickedAt=time
    wasHeld=true
    const aspect=(camera as PerspectiveCamera).aspect??1
    const wide=smooth((aspect-.45)/.63)
    const raised=reduced ? 1 : smooth((time-pickedAt)/.206)
    const step=reduced || !owner ? 0 : owner.travel*Math.PI/1.95
    const sway=reduced ? 0 : Math.sin(time*1.94)*.006+.012*Math.sin(step)
    const windup=Math.sin(charge*Math.PI)
    const dip=1-raised
    // Carry across the body. The two hand sockets stay on their leather
    // wraps throughout the lift, walking gait and draw over the shoulder.
    pivot.set(mix(-.01,-.025,wide)+sway+mix(.004,.139,wide)*charge,
      mix(-.149,-.182,wide)+.042*charge-.067*windup-.318*dip+.011*Math.sin(step*2),
      mix(-.974,-.715,wide)+.109*charge+.064*dip)
    viewRotation.setFromEuler(euler.set(.865+.175*charge+.17*dip,
      .022-.125*charge,
      mix(-.378,-.956,wide)-.14*wide*charge+dip*.24+sway,'YXZ'))
      .multiply(floorRotation.setFromAxisAngle(handleAxis,mix(-.72,-.78,wide)+.34*charge))
    pivot.add(tipOffset.set(0,-.882,0).applyQuaternion(viewRotation))
    brush.position.copy(pivot).applyQuaternion(camera.quaternion)
      .add(pivot.set(camera.position.x,camera.position.y-deckHeight,camera.position.z))
    brush.quaternion.multiplyQuaternions(camera.quaternion,viewRotation)

    const pressure=smooth(p/sweepStart)*(1-smooth((p-sweepEnd)/(1-sweepEnd)))*(1-charge)
    if(pressure>0){
      const travel=to/sweepSpan
      const speed=1-travel*travel
      if(state.sweepAt!==null){
        // World space while the straws bear on the deck. Use exactly the
        // arc tested by insideSweep; compensate wrist roll at the cut edge.
        const yaw=state.yaw,c=Math.cos(yaw),s=Math.sin(yaw)
        const front=sweepFront(state.sweepAt,to)
        const roll=mix(.129,.276,wide)-mix(.318,.235,wide)*travel
        const lag=reduced?0:side*.032*speed
        edge.set(state.x+c*(to+lag)-s*front,0,state.z-s*(to+lag)-c*front)
        const rake=Math.atan2(front,1.7)+.365
        const thickness=.027*Math.sin(rake)-lag*Math.sin(roll)*Math.cos(rake)
        edge.y=(broomGround(edge.x,edge.z)??state.y)-deckHeight+thickness
        floorRotation.setFromEuler(euler.set(rake,yaw,-roll,'YXZ'))
        brush.position.lerp(edge,pressure)
        brush.quaternion.slerp(floorRotation,pressure)
        flex[0]=reduced?0:-side*speed*pressure
        flex[1]=Math.tan(roll)*pressure
      }else{
        // Dry strokes still respond to both buttons without moving litter
        // in mid-air. Reduced motion keeps a smaller screen-space gesture.
        edge.set(travel*mix(.21,.41,wide)-.148,-.488-.071*speed,-1.576)
          .applyQuaternion(camera.quaternion).add(pivot)
        const blend=pressure*(reduced?.31:1)
        brush.position.lerp(edge,blend)
        floorRotation.setFromEuler(euler.set(.9,.04,-.29+.12*travel,'YXZ')).premultiply(camera.quaternion)
        brush.quaternion.slerp(floorRotation,blend)
      }
    }
    manipulator.hold(camera,brush.position,brush.quaternion,aspect,.81*dip)
  }
  function slot(id:number,generation:number,x:number,z:number,landed:boolean,_reduced:boolean,heavy=false){
    return litter.sample(id,generation,x,z,landed,heavy,contact?current:undefined,from,to,player?.cart)
  }
  return {brush,spare,hand:manipulator.rig,frame,slot,version:()=>revision,time:()=>clock,
    placed:litter.placed,takeSound:litter.takeSound,contact:()=>contact?brush.position:null}
}
