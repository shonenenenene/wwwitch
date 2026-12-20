import { DoubleSide, Group, Mesh, MeshBasicMaterial, Quaternion, Vector3, type Camera, type Material } from 'three'
import { Batch } from '../batch.ts'
import { clawFingers, clawPalm, clawThumb, forearm, upperArm, wrist } from '../robotManipulator.ts'
import { deckHeight } from '../starter.ts'
import { BLOWER_TRIGGER_TRAVEL } from './garageBlower.ts'

const down=new Vector3(0,-1,0), up=new Vector3(0,1,0)
const palmAxis=new Vector3(0,-.064,0)
export const broomGrips={left:new Vector3(0,.682,0),right:new Vector3(0,1.108,0)} as const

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

export function yardBroomHands(surface?:Material){
  const rig=new Group()
  rig.name='BroomManipulators';rig.visible=false
  const material=new MeshBasicMaterial({vertexColors:true,toneMapped:false,color:0xe8ebe6,side:DoubleSide})
  if(surface){
    material.onBeforeCompile=surface.onBeforeCompile
    material.customProgramCacheKey=surface.customProgramCacheKey.bind(surface)
  }
  broomViewDepth(material,{value:1})
  const cameraOrigin=new Vector3(),lowerBody=new Vector3(),span=new Vector3(),bend=new Vector3()
  const roll=new Quaternion(), inverse=new Quaternion()
  const build=(parent:Group,name:string,draw:(batch:Batch,open?:number)=>void,hingeX=0,triggerIndex=false)=>{
    const part=new Group(),batch=new Batch()
    part.name=name;part.position.x=hingeX
    draw(batch);batch.attach(part,material)
    const mesh=part.children[0] as Mesh
    mesh.geometry.translate(-hingeX,0,0)
    if(hingeX){
      const bake=(paint:(target:Batch)=>void)=>{
        const target=new Group(),batch=new Batch()
        paint(batch);batch.attach(target,material)
        const shape=(target.children[0] as Mesh).geometry
        shape.translate(-hingeX,0,0)
        const attr=shape.attributes.position
        shape.dispose()
        return attr
      }
      const rest=mesh.geometry.attributes.position
      const linearDelta=(to:typeof rest,from:typeof rest)=>{
        for(let i=0;i<to.count;i++)to.setXYZ(i,to.getX(i)-from.getX(i),to.getY(i)-from.getY(i),to.getZ(i)-from.getZ(i))
        return to
      }
      const morph=[linearDelta(bake(b=>draw(b,1)),rest)]
      if(triggerIndex){
        const reach=bake(b=>clawFingers(b,0,0))
        morph.push(linearDelta(bake(b=>clawFingers(b,0,BLOWER_TRIGGER_TRAVEL)),reach))
        morph.splice(1,0,linearDelta(reach,rest))
      }
      mesh.geometry.morphTargetsRelative=true
      mesh.geometry.morphAttributes.position=morph
      mesh.updateMorphTargets()
    }
    parent.add(part)
    return part
  }
  const arms=(['left','right'] as const).map((side,index)=>{
    const label=index ? 'Right' : 'Left',sign=index ? 1 : -1
    const grip=new Group()
    grip.name='BroomGrip'+label;grip.scale.x=-sign
    rig.add(grip)
    build(grip,'BroomPalm'+label,clawPalm)
    const fingers=build(grip,'BroomFingers'+label,clawFingers,-.043,index===1)
    const thumb=build(grip,'BroomThumb'+label,clawThumb,-.044)
    const arm=build(rig,'BroomForearm'+label,forearm)
    const upper=build(rig,'BroomElbow'+label,upperArm)
    const fingerCurl=(fingers.children[0] as Mesh).morphTargetInfluences!
    const thumbCurl=(thumb.children[0] as Mesh).morphTargetInfluences!
    return {grip,fingers,thumb,fingerCurl,thumbCurl,arm,upper,sign,axis:broomGrips[side],point:new Vector3(),orientation:new Quaternion(),
      releasePoint:new Vector3(),releaseRotation:new Quaternion()}
  })
  let aspect=1
  function extend(link:Group,target:Vector3,camera:Camera){
    span.subVectors(target,link.position).applyQuaternion(inverse)
    link.scale.y=Math.max(.001,span.length())/.4
    link.quaternion.setFromUnitVectors(down,span.normalize()).premultiply(camera.quaternion)
  }
  function pose(a:typeof arms[number],camera:Camera,open:number,pressure?:number){
    const {grip,fingers,thumb,arm,upper,point,orientation,sign}=a
    grip.quaternion.copy(orientation)
    grip.position.copy(palmAxis).applyQuaternion(orientation).negate().add(point)
    a.fingerCurl[0]=open
    if(sign>0){
      a.fingerCurl[1]=pressure===undefined?0:1-open
      a.fingerCurl[2]=pressure===undefined?0:(1-open)*Math.max(0,Math.min(1,pressure))
    }
    a.thumbCurl[0]=Math.min(1,open*1.35)
    fingers.rotation.y=.44*open
    thumb.rotation.y=-.26*open
    arm.position.set(-sign*wrist[0],wrist[1],wrist[2]).applyQuaternion(orientation).add(grip.position)
    // The elbow bends down and out as the wrist reaches for the deck.
    // Solve in camera axes so the wrist hardware cannot flip when looking down.
    const elbowX=sign*(sign<0 ? .21*Math.min(aspect,1.58)+.038 : .26*Math.min(aspect,1.58)+.078)
    lowerBody.set(elbowX,sign<0 ? -.59 : -.52,-.32).applyQuaternion(camera.quaternion).add(cameraOrigin)
    const distance=lowerBody.distanceTo(arm.position)
    const reach=Math.min(1,Math.max(0,(distance-.5)/.43))
    bend.set(sign*.095,-.117,.02).applyQuaternion(camera.quaternion)
    upper.position.lerpVectors(arm.position,lowerBody,1-.49*reach).addScaledVector(bend,reach)
    extend(arm,upper.position,camera)
    upper.visible=reach>.01
    if(upper.visible)extend(upper,lowerBody,camera)
  }
  function origin(camera:Camera){
    cameraOrigin.set(camera.position.x,camera.position.y-deckHeight,camera.position.z)
    inverse.copy(camera.quaternion).invert()
  }
  function hold(camera:Camera,position:Vector3,rotation:Quaternion,viewAspect:number,open=0,toolGrip?:Vector3,pressure=0,oneHanded=false){
    aspect=viewAspect;origin(camera)
    for(const a of arms){
      const show=!oneHanded||a.sign>0
      a.grip.visible=a.arm.visible=show
      if(!show){a.upper.visible=false;continue}
      if(toolGrip){if(a.sign<0)a.point.copy(toolGrip);else a.point.set(0,0,0)}else a.point.copy(a.axis)
      a.point.applyQuaternion(rotation).add(position)
      a.orientation.copy(rotation).multiply(roll.setFromAxisAngle(up,a.sign<0?.79:-.07))
      pose(a,camera,Math.min(1,open*(a.sign<0?1.32:1)),toolGrip?pressure:undefined)
    }
    rig.visible=true
  }
  function release(camera:Camera){
    origin(camera)
    for(const a of arms){
      a.releasePoint.copy(a.point).sub(cameraOrigin).applyQuaternion(inverse)
      a.releaseRotation.copy(inverse).multiply(a.orientation)
    }
  }
  function recoil(camera:Camera,p:number,charged:boolean){
    origin(camera)
    for(const a of arms){
      const punch=Math.sin(Math.PI*Math.min(1,p*(a.sign<0?1.88:1.55)))
      a.point.copy(a.releasePoint)
      a.point.x+=a.sign*(.064*punch+.19*p*p)
      a.point.y+=(charged ? (a.sign<0?.035:.105) : -.056)*punch-1.08*p*p
      a.point.z-=(charged ? (a.sign<0?.13:.31) : .095)*punch
      a.point.applyQuaternion(camera.quaternion).add(cameraOrigin)
      a.orientation.copy(camera.quaternion).multiply(a.releaseRotation)
        .multiply(roll.setFromAxisAngle(up,a.sign*-.56*Math.sin(p*Math.PI)))
      pose(a,camera,Math.min(1,(a.sign<0?.65:.48)+p*3.1))
    }
    rig.visible=p<1
  }
  return {rig,hold,release,recoil}
}
