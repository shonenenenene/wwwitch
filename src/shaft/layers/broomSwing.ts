import { Euler, Quaternion, Vector3, type Camera } from 'three'
import { broomGround } from '../broomCollision.ts'
import { deckHeight } from '../starter.ts'
import { broomLength, sweepCurve, sweepFront, type BroomState, type sweepProfile } from '../yardSweeping.ts'
import { broomGrips } from './yardBroomHand.ts'

const smooth=(t:number)=>t*t*(3-2*t)
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const pose=()=>({tip:new Vector3(),rotation:new Quaternion()})
type Pose=ReturnType<typeof pose>

// All poses are camera-relative except for the actual patch of ground. Solve
// the rigid handle from the path of its tip and a guide for the upper hand.
export function createBroomSwing(){
  const idle=pose(),back=pose(),floor=pose(),finish=pose(),follow=pose(),out=pose()
  const angles=new Euler(0,0,0,'YXZ'),inverse=new Quaternion(),correction=new Quaternion()
  const origin=new Vector3(),tangent=new Vector3(),wrist=new Vector3(),guide=new Vector3(),axis=new Vector3()
  const groundPoint=new Vector3()

  function between(a:Pose,b:Pose,t:number,lead:number,bow:number,drop:number,velocity=0){
    const u=smooth(t),arc=4*t*(1-t)
    out.tip.lerpVectors(a.tip,b.tip,u)
    out.tip.x+=bow*arc*arc
    out.tip.y-=drop*arc*arc
    if(velocity)out.tip.addScaledVector(tangent,velocity)

    // Wrists initiate the turn. Keep the handle out of the lens when its
    // bristles pass the hip, without stretching it or sliding either grip.
    wrist.copy(broomGrips.right).applyQuaternion(a.rotation).add(a.tip)
    guide.copy(broomGrips.right).applyQuaternion(b.rotation).add(b.tip)
    wrist.lerp(guide,smooth(t+lead*arc))
    wrist.y-=drop*arc*arc
    guide.subVectors(wrist,out.tip)
    const length=guide.length()
    guide.divideScalar(length||1)
    // Settle the hands lower during the draw. Lift clear of the floor
    // between contact and the carry pose, including when looking down.
    const wristWeight=b===back ? .68 : .32
    out.tip.y+=guide.y*wristWeight*arc*(length-broomGrips.right.y)
    if(a===floor || b===floor)out.tip.z+=.09*arc*arc
    out.rotation.slerpQuaternions(a.rotation,b.rotation,u)
    axis.set(0,1,0).applyQuaternion(out.rotation)
    out.rotation.premultiply(correction.setFromUnitVectors(axis,guide))
  }

  function applyPose(tip:Vector3,rotation:Quaternion){
    tip.copy(out.tip);rotation.copy(out.rotation)
    // Swing the handle out in front of the lens as it changes sides.
    // Ease into the limit over the last 24 cm of clearance.
    const handleZ=tip.z+broomLength*axis.set(0,1,0).applyQuaternion(rotation).z
    const excess=Math.max(0,handleZ+.39)
    tip.z-=excess<.24?excess*excess/.48:excess-.12
  }

  function animate(b:BroomState,camera:Camera,tip:Vector3,rotation:Quaternion,flex:number[],
    profile:ReturnType<typeof sweepProfile>,p:number,to:number,wide:number,reduced:boolean){
    if(!b.windup && p>=1)return
    const {drive,span,start,end}=profile
    const side=b.windup?Math.sign(b.windup):b.direction
    const draw=b.windup?Math.abs(b.windup):b.force
    idle.tip.copy(tip);idle.rotation.copy(rotation)

    if(b.windup || p<start){
      back.tip.set(-side*mix(.84,.94,wide),-.79,.27)
      back.rotation.setFromEuler(angles.set(-1.04,0,-side*.71))
      between(idle,back,draw,.065,-side*.23,.13)
      if(b.windup || p===0)return applyPose(tip,rotation)
      back.tip.copy(out.tip);back.rotation.copy(out.rotation)
    }

    const travel=to/span,speed=1-travel*travel
    const distance=b.sweepAt
    const drag=reduced?0:side*(.032+.038*drive)*speed
    const roll=mix(mix(.129,.276,wide)-mix(.318,.235,wide)*travel,.12-.58*travel,drive)
    origin.copy(camera.position);origin.y-=deckHeight
    inverse.copy(camera.quaternion).invert()
    if(distance!==null){
      const yaw=b.yaw,c=Math.cos(yaw),s=Math.sin(yaw)
      const front=sweepFront(distance,to)
      const rake=Math.atan2(front,1.7)+.365+.07*drive
      const x=b.x+c*to-s*front,z=b.z-s*to-c*front
      groundPoint.set(x,(broomGround(x,z)??b.y)-deckHeight,z)
      floor.rotation.setFromEuler(angles.set(rake,yaw,-roll))
      // Move the rigid part ahead by exactly the amount the straw bends back.
      floor.tip.set(drag,0,0).applyQuaternion(floor.rotation).add(groundPoint)
      floor.tip.y+=.027*Math.sin(rake)
      floor.tip.sub(origin).applyQuaternion(inverse)
      floor.rotation.premultiply(inverse)
      const slope=-2*sweepCurve*to
      tangent.set(c-s*slope,0,-s-c*slope).applyQuaternion(inverse)
    }else{
      // A missed swing travels below the reticle, with no ground interaction.
      const reach=mix(mix(.21,.41,wide),.75,drive)
      floor.tip.set(travel*reach-.148*(1-drive),-.51-.071*speed-.035*drive,-1.576-.18*drive*speed)
      floor.rotation.setFromEuler(angles.set(1.11+.23*drive,.04,-mix(.29-.12*travel,roll,drive)))
      tangent.set(reach/span,.142*travel/span,.36*drive*travel/span)
      if(reduced){
        floor.tip.lerp(idle.tip,.69)
        floor.rotation.slerp(idle.rotation,.69)
        tangent.multiplyScalar(.31)
      }
    }
    // Hermite tangents match the nonzero edge speed in sweepSide. The tip
    // crosses the entry and exit without pausing or revisiting the carry pose.
    tangent.multiplyScalar(side*2*span*profile.coast/(end-start))
    let press=1
    if(p<start){
      const t=p/start
      press=smooth(t)
      // A partial draw still needs to clear the hip on the way out.
      const bow=drive*(.115+1.32*(1-drive))
      between(back,floor,t,.11,-side*bow,-.04,start*t*t*(t-1))
    }else if(p<=end){
      tip.copy(floor.tip);rotation.copy(floor.rotation)
    }else{
      // Blend the distance of the follow-through, keeping time to lift
      // the brush even on the shortest tap.
      const t=(p-end)/(1-end),turn=.36
      const weight=reduced ? .31*drive : drive
      press=1-smooth(t)
      between(floor,idle,t,0,0,0,(1-end)*t*(1-t)**2)
      if(weight>0){
        follow.tip.copy(out.tip);follow.rotation.copy(out.rotation)
        finish.tip.set(side*1.16,-.54,-1.23)
        finish.rotation.setFromEuler(angles.set(1.27,0,side*.86))
        if(t<turn){
          const u=t/turn
          between(floor,finish,u,-.06,side*.035,-.09,(1-end)*turn*u*(1-u)**2)
        }else{
          between(finish,idle,(t-turn)/(1-turn),0,0,.10)
        }
        press=mix(press,1-smooth(Math.min(1,t/turn)),weight)
        out.tip.lerp(follow.tip,1-weight)
        out.rotation.slerp(follow.rotation,1-weight)
      }
    }
    if(distance!==null){
      flex[0]=-drag/.032
      flex[1]=Math.tan(roll)*press
    }
    if(p<start || p>end)applyPose(tip,rotation)
  }
  return {animate,groundPoint}
}
