import { Euler, Quaternion, Vector3, type Mesh, type BufferGeometry, type Camera, type PerspectiveCamera, type Material } from 'three'
import { yardProps } from '../repairYard.ts'
import { deckHeight } from '../starter.ts'
import { broomGravity, broomStrokeSeconds, insideSweep, type BroomState, type BroomRest } from '../yardSweeping.ts'
import { sorghumBroom } from './sorghumBroom.ts'
import { broomViewDepth, yardBroomHands } from './yardBroomHand.ts'

const saturate=(t:number)=>Math.max(0,Math.min(1,t))
const smooth=(t:number)=>{t=saturate(t);return t*t*(3-2*t)}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

/** One shared sorghum mesh for the rack, the player's hand and its resting place. */
export function yardBroomRuntime(material:Material, slots:number) {
  const brush=sorghumBroom(material),manipulator=yardBroomHands()
  const heldDepth={value:0}
  broomViewDepth((brush.children[0] as Mesh<BufferGeometry,Material>).material,heldDepth)
  const pivot=new Vector3(),tipOffset=new Vector3(),viewRotation=new Quaternion()
  const flightRotation=new Quaternion(), spinAxis=new Vector3(1,0,0), launchOffset=new Vector3()
  brush.name='CourtBroom'
  const [rackX,rackZ]=yardProps.sweeper
  const rackRotation=new Quaternion().setFromEuler(new Euler(-.21,.17,-.03,'YXZ'))
  function rack(){brush.position.set(rackX,.004,rackZ);brush.quaternion.copy(rackRotation)}
  rack()
  const cleared=new Int32Array(slots).fill(-2147483648)
  const started=new Float64Array(slots).fill(-Infinity)
  const dx=new Float32Array(slots), dz=new Float32Array(slots)
  const releasePosition=new Vector3(),targetPosition=new Vector3()
  const releaseRotation=new Quaternion(),targetRotation=new Quaternion(),euler=new Euler()
  let current:BroomState|undefined,stroke=0,clock=0,strokeStart=-Infinity,contact=false,hit=false,revision=0
  let lastDrop:BroomRest|null=null, dropTime=-Infinity, dropDuration=.32
  let wasHeld=false, launched=false, releaseAt=-Infinity, pickedAt=-Infinity, rackAt=-Infinity, chargedRelease=false
  function frame(state:BroomState,camera:Camera,time:number,active:boolean,reduced:boolean){
    clock=time
    if(state!==current){
      current=state;stroke=state.strokes;strokeStart=-Infinity;hit=false;contact=false
      lastDrop=state.drop;dropTime=-Infinity
      launchOffset.set(0,0,0);wasHeld=launched=chargedRelease=false;releaseAt=pickedAt=rackAt=-Infinity;manipulator.rig.visible=false
      cleared.fill(-2147483648);started.fill(-Infinity);revision++
    }
    if(state.strokes!==stroke){
      stroke=state.strokes;strokeStart=time;hit=false
    }
    const age=time-strokeStart
    contact=active && state.held && !hit && age>= (reduced ? 0 : .10) && age<=broomStrokeSeconds
    if(contact){hit=true;revision++}
    if(!state.held){
      strokeStart=-Infinity;hit=true
      brush.visible=true;heldDepth.value=0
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
      if(!active || reduced || released>=.24)manipulator.rig.visible=false
      else manipulator.recoil(camera,released/.24,chargedRelease)
      if(flight){
        if(!launched && !chargedRelease)
          releaseRotation.setFromEuler(euler.set(-.34,flight.yaw-.22,-.48,'YXZ'))
        launched=true
        brush.position.set(flight.x,flight.y-deckHeight,flight.z)
          .addScaledVector(launchOffset,reduced ? 0 : 1-smooth(flight.age/.13))
        brush.quaternion.copy(releaseRotation).multiply(flightRotation.setFromAxisAngle(spinAxis,flight.spin))
        return
      }
      const drop=state.drop
      if(!drop){
        lastDrop=null;launched=false;rack()
        const returning=reduced ? 1 : saturate((time-rackAt)/.23)
        if(returning<1){
          brush.position.lerp(releasePosition,1-smooth(returning))
          brush.quaternion.slerp(releaseRotation,1-smooth(returning))
        }
        return
      }
      if(lastDrop!==drop){
        lastDrop=drop;dropTime=time;dropDuration=launched ? .12 : .32;launched=false
        releasePosition.copy(brush.position);releaseRotation.copy(brush.quaternion)
      }
      const t=reduced ? 1 : saturate((time-dropTime)/dropDuration)
      // The tip lands at the selected point; the grip falls towards the player, not through the next wall.
      targetPosition.set(drop.x,drop.y-deckHeight+.032,drop.z)
      targetRotation.setFromEuler(euler.set(Math.PI/2,drop.yaw,.012,'YXZ'))
      const k=smooth(t)
      brush.position.copy(releasePosition).lerp(targetPosition,k)
      brush.position.y+=(dropDuration>.2 ? .045 : .006)*Math.sin(t*Math.PI)
      brush.quaternion.slerpQuaternions(releaseRotation,targetRotation,k)
      return
    }
    lastDrop=null;launched=false;rackAt=-Infinity
    brush.visible=active;heldDepth.value=Number(active)
    if(!active){wasHeld=false;manipulator.rig.visible=false;return}
    if(!wasHeld)pickedAt=time
    wasHeld=true
    const p=saturate(age/broomStrokeSeconds),side=state.direction
    const charge=smooth(state.charge||0)
    // Shoulder-width movement around the middle of the visible stalks. The
    // floor test is separate: the same view gesture still works looking up.
    const blend=smooth(p/.19)*(1-smooth((p-.76)/.24))*(1-charge)
    const travel=mix(-1,1,smooth((p-.18)/.55)),sweep=side*travel
    const reach=blend*(reduced ? .36 : 1)
    const aspect=(camera as PerspectiveCamera).aspect??1
    const wide=smooth((aspect-.45)/.63), span=mix(.15,.31,wide)
    const raised=reduced ? 1 : smooth((time-pickedAt)/.19)
    pivot.set(mix(.032,.015,wide)+sweep*span*reach+mix(-.025,.055,wide)*charge,
      -.232-.068*reach-.17*(1-raised)+.055*charge,
      mix(-1.22,-1.09,wide)-.17*reach+.20*charge)
    viewRotation.setFromEuler(euler.set(.20+.16*reach-.16*charge,
      -.10+.23*sweep*reach+.14*charge,
      mix(-.75,-.98,wide)+(.42+.15*sweep)*reach-.12*charge,'YXZ'))
    tipOffset.set(0,-.48,0).applyQuaternion(viewRotation)
    brush.position.copy(pivot).add(tipOffset).applyQuaternion(camera.quaternion)
      .add(pivot.set(camera.position.x,camera.position.y-deckHeight,camera.position.z))
    brush.quaternion.copy(camera.quaternion).multiply(viewRotation)
    manipulator.hold(camera,brush.position,brush.quaternion,aspect,.34*(1-raised))
  }
  const visual={amount:1,x:0,z:0,lift:0}
  function slot(id:number,generation:number,x:number,z:number,landed:boolean,reduced:boolean) {
    if(contact && current && landed && cleared[id]!==generation && insideSweep(current,x,z)){
      cleared[id]=generation;started[id]=clock;current.collected++
      const side=.49*current.direction
      dx[id]=Math.cos(current.yaw)*side-Math.sin(current.yaw)*.12
      dz[id]=-Math.sin(current.yaw)*side-Math.cos(current.yaw)*.12
    }
    const u=cleared[id]!==generation ? 0 : reduced ? 1 : saturate((clock-started[id])/.34)
    const k=smooth(u)
    visual.amount=1-k;visual.x=dx[id]*k;visual.z=dz[id]*k;visual.lift=.045*Math.sin(u*Math.PI)
    return visual
  }
  return {brush,hand:manipulator.rig,frame,slot,version:()=>revision,time:()=>clock}
}
