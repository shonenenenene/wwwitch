import { Group, Mesh, MeshBasicMaterial, Quaternion, Vector3, type Camera, type Material } from 'three'
import { Batch } from '../batch.ts'
import { clawFingers, clawPalm, clawThumb, forearm, wrist } from '../robotManipulator.ts'
import { deckHeight } from '../starter.ts'

const down=new Vector3(0,-1,0), up=new Vector3(0,1,0)
const palmAxis=new Vector3(0,-.064,0)
const PalmWidth=1.19
const stalkPoint=(y:number)=>new Vector3(.006*Math.sin(y*6)-.009*y,y,-.01*y)
export const broomGrips={left:stalkPoint(.435),right:stalkPoint(.741)} as const

// Hold the viewmodel in front of the world (as on the shaft manipulator), but
// keep normal relative Z between straw, fingers and cuffs. In flight and on the
// floor the very same broom mesh uses ordinary world depth again.
export function broomViewDepth(material:Material,held:{value:number}){
  const before=material.onBeforeCompile,cache=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>cache+'-broom-view'
  material.onBeforeCompile=(shader,renderer)=>{
    before.call(material,shader,renderer)
    shader.uniforms.broomView=held
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float broomView;')
      .replace('#include <project_vertex>',
        '#include <project_vertex>\n gl_Position.z=mix(gl_Position.z,-.96*gl_Position.w+.035*gl_Position.z,broomView);')
  }
}

export function yardBroomHands(){
  const rig=new Group()
  rig.name='BroomManipulators';rig.visible=false
  const material=new MeshBasicMaterial({vertexColors:true,toneMapped:false,color:0xdfdbd3})
  broomViewDepth(material,{value:1})
  const cameraOrigin=new Vector3(),lowerBody=new Vector3(),span=new Vector3()
  const roll=new Quaternion(), inverse=new Quaternion()
  const build=(parent:Group,name:string,draw:(batch:Batch)=>void,hingeX=0)=>{
    const part=new Group(),batch=new Batch()
    part.name=name;part.position.x=hingeX
    draw(batch);batch.attach(part,material)
    ;(part.children[0] as Mesh).geometry.translate(-hingeX,0,0)
    parent.add(part)
    return part
  }
  const arms=(['left','right'] as const).map((side,index)=>{
    const label=index ? 'Right' : 'Left',sign=index ? 1 : -1
    const grip=new Group()
    grip.name='BroomGrip'+label;grip.scale.set(-sign*PalmWidth,1,PalmWidth)
    rig.add(grip)
    build(grip,'BroomPalm'+label,clawPalm)
    const fingers=build(grip,'BroomFingers'+label,clawFingers,-.043)
    const thumb=build(grip,'BroomThumb'+label,clawThumb,-.044)
    const arm=build(rig,'BroomForearm'+label,forearm)
    return {grip,fingers,thumb,arm,sign,axis:broomGrips[side],point:new Vector3(),orientation:new Quaternion(),
      releasePoint:new Vector3(),releaseRotation:new Quaternion()}
  })
  let aspect=1
  function pose(a:typeof arms[number],camera:Camera,open:number){
    const {grip,fingers,thumb,arm,point,orientation,sign}=a
    grip.quaternion.copy(orientation)
    grip.position.copy(palmAxis).applyQuaternion(orientation).negate().add(point)
    fingers.rotation.y=-.83*open
    thumb.rotation.y=.56*open
    arm.position.set(-sign*PalmWidth*wrist[0],wrist[1],PalmWidth*wrist[2]).applyQuaternion(orientation).add(grip.position)
    // Each elbow extends to its own edge of the frame. Only the wrist moves
    // with the stalks, so both hands stay attached even under a fast camera turn.
    // The forward (left) arm exits closer to the body than the rear
    // arm, keeping its cuff below rather than across the straw fan.
    const elbowX=sign*(sign<0 ? .18*Math.min(aspect,1.58)+.025 : .37*Math.min(aspect,1.58)+.078)
    lowerBody.set(elbowX,sign<0 ? -.57 : -.49,-.18).applyQuaternion(camera.quaternion).add(cameraOrigin)
    span.copy(lowerBody).sub(arm.position)
    arm.scale.set(1,Math.max(.001,span.length())/.4,1)
    arm.quaternion.setFromUnitVectors(down,span.normalize())
  }
  function origin(camera:Camera){
    cameraOrigin.set(camera.position.x,camera.position.y-deckHeight,camera.position.z)
  }
  function hold(camera:Camera,position:Vector3,rotation:Quaternion,viewAspect:number,open=0){
    aspect=viewAspect;origin(camera)
    for(const a of arms){
      a.point.copy(a.axis).applyQuaternion(rotation).add(position)
      a.orientation.copy(rotation).multiply(roll.setFromAxisAngle(up,a.sign*-.24))
      pose(a,camera,open)
    }
    rig.visible=true
  }
  function release(camera:Camera){
    origin(camera);inverse.copy(camera.quaternion).invert()
    for(const a of arms){
      a.releasePoint.copy(a.point).sub(cameraOrigin).applyQuaternion(inverse)
      a.releaseRotation.copy(inverse).multiply(a.orientation)
    }
  }
  function recoil(camera:Camera,p:number,charged:boolean){
    origin(camera)
    const punch=Math.sin(Math.PI*Math.min(1,p*2.35))
    for(const a of arms){
      a.point.copy(a.releasePoint)
      a.point.x+=a.sign*(.08*punch+.20*p*p)
      a.point.y+=(charged ? .104 : .027)*punch-.74*p*p
      a.point.z-=(charged ? .24 : .095)*punch
      a.point.applyQuaternion(camera.quaternion).add(cameraOrigin)
      a.orientation.copy(camera.quaternion).multiply(a.releaseRotation)
        .multiply(roll.setFromAxisAngle(up,a.sign*-.56*Math.sin(p*Math.PI)))
      pose(a,camera,Math.min(1,.26+p*3.1))
    }
    rig.visible=p<1
  }
  return {rig,hold,release,recoil}
}
