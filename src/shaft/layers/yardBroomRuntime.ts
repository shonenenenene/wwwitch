import { blowerCentre } from '../blowerFlight.ts'
import { buildGarageBlower, setGarageBlowerTrigger, LEFT_GRIP, BL_BASE_Y, blowerOutlet } from './garageBlower.ts'
import { Euler, Quaternion, Vector3, type Mesh, type BufferGeometry, type Camera, type PerspectiveCamera, type Material } from 'three'
import { blowerRange } from '../blowerAir.ts'
import { sweptLitter } from './sweptLitter.ts'
import { deckHeight } from '../starter.ts'
import { aimStroke, broomBalance, broomGravity, broomHalfWidth, broomLength, broomRadius, broomStrokeSeconds, broomRacks, sweepEnd, sweepFront,
  sweepSide, sweepSpan, sweepStart, type BroomState, type BroomRest } from '../yardSweeping.ts'
import { blowerObstructed,broomGround } from '../broomCollision.ts'
import { traceBlowerJet } from './yardToolAir.ts'
import type { FlareCollision } from '../flareCollision.ts'
import { repairShedSite } from '../repairYard.ts'
import type { Player, Input } from '../motion.ts'
import { sorghumBroom } from './sorghumBroom.ts'
import { broomViewDepth, yardBroomHands } from './yardBroomHand.ts'

const saturate=(t:number)=>Math.max(0,Math.min(1,t))
const smooth=(t:number)=>{t=saturate(t);return t*t*(3-2*t)}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

/** One physical yard broom and one garage blower. Each keeps its own rest/drop state. */
export function yardBroomRuntime(material:Material, slots:number) {
  const brush=sorghumBroom(material),manipulator=yardBroomHands(material)
  const heldDepth={value:0}
  const straw=brush.children[0] as Mesh<BufferGeometry,Material>,flex=straw.morphTargetInfluences!
  broomViewDepth(straw.material,heldDepth)
  const pivot=new Vector3(),tipOffset=new Vector3(),viewRotation=new Quaternion(),handleAxis=new Vector3(0,1,0)
  const flightRotation=new Quaternion(), spinAxis=new Vector3(), launchOffset=new Vector3()
  const floorRotation=new Quaternion(),edge=new Vector3()
  brush.name='CourtBroom'
  const spare=buildGarageBlower(material),blowerDepth={value:0}
  broomViewDepth((spare.children[0] as Mesh<BufferGeometry,Material>).material,blowerDepth)
  const litter=sweptLitter(slots)
  const rackRotation=new Quaternion().setFromEuler(new Euler(-.21,.17,-.03,'YXZ'))
  function rack(_index=0){const [x,z]=broomRacks[0];brush.position.set(x,.004,z);brush.quaternion.copy(rackRotation)}
  const blowerPivot=new Vector3()
  function parkedBlower(rest:BroomRest|null){
    const [x,z]=broomRacks[1]
    spare.position.set(rest?.x??x,rest ? rest.y-deckHeight-BL_BASE_Y+.003 : .222056,rest?.z??z)
    spare.rotation.set(rest?0:1.22,rest?.yaw??repairShedSite.yaw,0,'YXZ')
    if(rest?.balanced)spare.position.sub(blowerPivot.set(blowerCentre[0],0,blowerCentre[2]).applyQuaternion(spare.quaternion))
  }
  rack();parkedBlower(null)
  const blowerStart=new Vector3(),blowerFrom=new Quaternion(),blowerPose=new Vector3()
  let blowerState:BroomState|undefined,wasBlowerHeld=false,blowerCatch=-100,blowerRest:BroomRest|null=null,blowerFlight=false
  const outlet={origin:new Vector3(),direction:new Vector3(),length:0,power:0}
  const airWorldOrigin=new Vector3(),measuredAir={origin:airWorldOrigin,direction:outlet.direction}
  const brushDrift=new Vector3()
  let dustPoint:Vector3|null=null
  const pathToTool=new Vector3(),sight=new Vector3()
  let pressure=0,lastPressureTime=-1
  function renderBlower(b:BroomState,camera:Camera,time:number,active:boolean,reduced:boolean,owner?:Player,input?:Input,
    shaftCarry=false,shaftCollision?:FlareCollision){
    outlet.power=outlet.length=0;dustPoint=null;b.airJet=null
    if(b!==blowerState){pressure=0;blowerState=b;wasBlowerHeld=false;blowerFlight=false;blowerCatch=-100;blowerRest=null}
    const holding=b.rack===1&&b.held
    const rest=b.rack===1?b.drop:b.spareDrop
    const flight=b.rack===1?b.flight:null
    spare.visible=!b.lost[1]&&(!holding||active)
    blowerDepth.value=Number(holding&&active)
    const dt=Math.max(0,Math.min(.1,time-lastPressureTime));lastPressureTime=time
    const aim=Number(holding&&active&&b.blowing&&!b.charge)
    pressure=holding&&active ? (reduced?aim:mix(pressure,aim,1-Math.exp(-dt*23))) : 0
    setGarageBlowerTrigger(spare,pressure)
    if(holding && active){
      const aspect=(camera as PerspectiveCamera).aspect??1,wide=smooth((aspect-.4)/.85)
      const charge=smooth(b.charge),wave=reduced?0:Math.sin(time*1.72)*.003
      if(!wasBlowerHeld)blowerCatch=time
      const lift=reduced?1:smooth((time-blowerCatch)/.23)
      const tremor=reduced||!b.blowing?0:Math.sin(time*45)*.0016
      blowerPose.set(.116+.149*wide+(shaftCarry?.018:0),-.196-.07*wide-(1-lift)*.24+.07*charge+wave,-.64+.16*wide+.09*charge)
      spare.position.copy(blowerPose).applyQuaternion(camera.quaternion)
      spare.position.add(pivot.set(camera.position.x,camera.position.y-deckHeight,camera.position.z))
      // Converge on the actual camera ray, including touch look and head motion.
      camera.getWorldDirection(sight)
      const floor=shaftCarry?null:broomGround(camera.position.x,camera.position.z)
      const focus=floor!==null && sight.y<-.12
        ? Math.max(1.55,Math.min(blowerRange,(camera.position.y-floor)/-sight.y)) : 5
      const range=focus+blowerPose.z
      const elevation=Math.atan2(.087-blowerPose.y,Math.hypot(range,blowerPose.x))
      viewRotation.setFromEuler(euler.set(elevation+.32*charge+tremor,Math.atan2(blowerPose.x,range),.055-.11*charge,'YXZ'))
      spare.quaternion.multiplyQuaternions(camera.quaternion,viewRotation)
      manipulator.hold(camera,spare.position,spare.quaternion,aspect,.7*(1-lift),LEFT_GRIP,pressure,shaftCarry)
      if(owner&&input){b.airAspect=aspect;b.x=owner.x;b.y=owner.y;b.z=owner.z;b.yaw=input.yaw;b.airPitch=input.pitch}
      if(pressure>.025){
        outlet.origin.set(...blowerOutlet).applyQuaternion(spare.quaternion).add(spare.position)
        airWorldOrigin.copy(outlet.origin);airWorldOrigin.y+=deckHeight
        outlet.direction.copy(camera.position).addScaledVector(sight,focus).sub(airWorldOrigin).normalize()
        if(aim)b.airJet=measuredAir
        // The first-person mesh can be rendered over a nearby wall. Do not
        // emit a world-space effect from the other side of that wall.
        if(shaftCarry){
          pathToTool.subVectors(airWorldOrigin,camera.position)
          const wall=shaftCollision?.lampProbe
          if(!wall || wall(camera.position,pathToTool.x,pathToTool.y,pathToTool.z)>.968){
            const {x,y,z}=outlet.direction
            outlet.length=blowerRange*(wall?.(airWorldOrigin,x*blowerRange,y*blowerRange,z*blowerRange)??1);outlet.power=pressure
          }
        }else if(!blowerObstructed(camera.position,airWorldOrigin,owner?.cart)){
          const cast=traceBlowerJet(outlet.origin,outlet.direction,owner?.cart)
          outlet.length=cast.length;outlet.power=pressure
          if(aim)dustPoint=cast.floor
        }
      }
      wasBlowerHeld=true;blowerRest=null;blowerFlight=false
      return
    }
    if(wasBlowerHeld){
      manipulator.release(camera)
      blowerStart.copy(spare.position);blowerFrom.copy(spare.quaternion);blowerCatch=flight ? time-flight.age : time
    }
    const age=flight?.age??time-blowerCatch
    if(b.rack===1){
      if((active||b.inShaft)&&!reduced&&(wasBlowerHeld||blowerFlight)&&age<.23)manipulator.recoil(camera,age/.23,!!flight)
      else manipulator.rig.visible=false
    }
    if(flight?.blower){
      blowerFlight=true
      spare.rotation.set(flight.pitch,flight.yaw,flight.blower.bank,'YXZ')
      spare.position.set(flight.x,flight.y-deckHeight,flight.z)
        .sub(blowerPivot.set(...blowerCentre).applyQuaternion(spare.quaternion))
      if(b.inShaft&&!reduced){
        const handoff=smooth(flight.age/.12)
        spare.position.lerp(blowerStart,1-handoff)
        spare.quaternion.slerp(blowerFrom,1-handoff)
      }
    }else{
      const settling=!!rest && rest!==blowerRest && blowerFlight
      if(settling){blowerStart.copy(spare.position);blowerFrom.copy(spare.quaternion);blowerCatch=time}
      parkedBlower(rest)
      const k=reduced||b.rack!==1?1:smooth((time-blowerCatch)/.21)
      if(k<1){spare.position.lerp(blowerStart,1-k);spare.quaternion.slerp(blowerFrom,1-k)}
      blowerRest=rest;blowerFlight=false
    }
    wasBlowerHeld=false
  }
  const releasePosition=new Vector3(),targetPosition=new Vector3()
  const releaseRotation=new Quaternion(),targetRotation=new Quaternion(),euler=new Euler()
  let current:BroomState|undefined,stroke=0,clock=0,strokeStart=-Infinity,contact=false,revision=0
  let previous=1,from=0,to=0,player:Player|undefined
  let lastDrop:BroomRest|null=null, dropTime=-Infinity, dropDuration=.32
  let wasHeld=false, launched=false, releaseAt=-Infinity, pickedAt=-Infinity, rackAt=-Infinity, chargedRelease=false
  function frame(state:BroomState,camera:Camera,time:number,active:boolean,reduced:boolean,owner?:Player,input?:Input,
    shaftCarry=false,shaftCollision?:FlareCollision){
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
    renderBlower(state,camera,time,active||shaftCarry,reduced,owner,input,shaftCarry,shaftCollision)
    if(state.rack===1){
      heldDepth.value=0;wasHeld=false;strokeStart=-Infinity;previous=1
      brush.visible=!state.lost[0]
      const rest=state.spareDrop
      straw.position.y=rest?.balanced?-broomBalance:0
      if(rest){brush.position.set(rest.x,rest.y-deckHeight+.032,rest.z);brush.rotation.set(Math.PI/2,rest.yaw,0,'YXZ')}
      else rack()
      contact=!!(active && owner?.grounded && state.held && state.blowing && !state.charge && outlet.length>.02)
      if(contact)revision++
      return
    }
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
    // Wind the bristles away from the destination, then follow through past contact.
    const pull=state.windup || side*state.force*(1-smooth(p/sweepStart))
    const finish=side*state.force*Math.sin(Math.PI*smooth((p-sweepEnd)/(1-sweepEnd)))
    // Draw the bristles around the hip first, then behind the shoulder plane.
    // The upper grip stays forward as the handle rotates around the lower grip.
    const draw=smooth(Math.abs(pull)),sign=Math.sign(pull)
    if(draw>0){
      const around=smooth(draw/.65)
      pivot.x=mix(pivot.x,-sign*.92,around)
      pivot.y=mix(pivot.y,-.89,draw)-.11*Math.sin(draw*Math.PI)
      pivot.z=mix(pivot.z,.36,smooth((draw-.22)/.78))
      floorRotation.setFromEuler(euler.set(-.85,-sign*.63,-sign*.14,'YXZ'))
      viewRotation.slerp(floorRotation,draw)
    }
    pivot.x+=finish*mix(.13,.34,wide)
    pivot.y+=Math.abs(finish)*.06
    viewRotation.multiply(floorRotation.setFromEuler(euler.set(0,0,finish*.28)))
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
        const lag=reduced?0:side*(.032+.046*state.force)*speed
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
  function slot(id:number,generation:number,x:number,z:number,landed:boolean,_reduced:boolean,heavy=false,clearance=.026,depth?:number,radius?:number){
    return litter.sample(id,generation,x,z,landed,heavy,contact?current:undefined,from,to,player?.cart,clearance,depth,radius)
  }
  return {brush,spare,hand:manipulator.rig,frame,slot,version:()=>revision,time:()=>clock,
    placed:litter.placed,takeSound:litter.takeSound,
    effectJet:()=>outlet.power>.025?outlet:null,
    effectFloor:()=>current?.rack===1?dustPoint:contact?brush.position:null,
    effectDrift:()=>current?.rack===1?outlet.direction:
      brushDrift.set(Math.cos(current?.yaw??0),0,-Math.sin(current?.yaw??0)).multiplyScalar((current?.direction??1)*(1+1.6*(current?.force??0)))}
}
