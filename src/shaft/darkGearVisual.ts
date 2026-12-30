import {
  BufferGeometry, Group, InstancedMesh, Object3D,
  Mesh, MeshBasicMaterial,
  Vector3, type PerspectiveCamera,
} from 'three'
import { Batch, type XYZ } from './batch.ts'
import { drum, wire } from './layers/machinery.ts'
import { flareLifetime, igniteAt, maxLights, flareBag, type DarkGear } from './darkGear.ts'
import { animateThrow } from './svetochMotion.ts'
import { claw, forearm, wrist } from './robotManipulator.ts'
import { createFlareFx, flareLabelAngle, redStick } from './flareFx.ts'
import { createShadowVisual } from './shadowFx.ts'
import { lift, smooth } from './route.ts'
import { applyPS1Material, type lightingUniforms } from '../components/Scene/ps1.ts'

const tau=Math.PI*2
const rubber=0x16161b, clay=0x945540, steel=0x898273, enamel=0xd6c197
const hot=0xff4a21

function equipment(parent:Group,name:string,make:(m:Batch)=>void,hand=false){
  const g=new Group(), batch=new Batch()
  g.name=name
  make(batch)
  const material=new MeshBasicMaterial({vertexColors:true,toneMapped:false})
  if(hand){
    // Очень близкая к камере кисть остаётся поверх перил, но детали кисти
    // перекрывают друг друга обычным тестом глубины. Отдельный проход не нужен.
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n gl_Position.z = -.96*gl_Position.w + .035*gl_Position.z;')
    }
    material.customProgramCacheKey=()=> 'in-hand'
  }
  batch.attach(g,material)
  parent.add(g)
  return g
}

// Тёмная парусина, раскрытый чехол, светоотражатели и уцелевшие красные колпачки.
function rescueKit(m:Batch){
  // Полупустая сумка: мягкие углы, провисшая молния, лента уходит к полу.
  const path=(j:number,t:number):XYZ=>{
    const a=tau*j/28, c=Math.cos(a), s=Math.sin(a)
    const round=(n:number)=>Math.sign(n)*Math.abs(n)**.55
    const fold=.013*Math.sin(7*a-4*t)+.019*Math.sin(9*t+2*a)
    const x=round(c)*(.456+.038*Math.sin(t*Math.PI)-.043*t+fold)
    const z=round(s)*(.238+.03*Math.sin(t*Math.PI)-.043*t+fold)
    return [x,.018+.377*t+t*t*(.069*Math.abs(c)-.028*s+.022*Math.sin(5*a)),z]
  }
  for(let i=0;i<28;i++){
    const c=Math.cos(tau*i/28)
    for(let k=0;k<6;k++){
      const lo=k/6,hi=(k+1)/6
      const shade=Math.round(13*c+7*Math.cos(i*2.83+k*1.27)+4*k)*0x10101
      m.quad(path(i,lo),path(i,hi),path(i+1,hi),path(i+1,lo),(k===0?0x393336:0x5c5644)+shade)
    }
    const a=path(i,1),b=path(i+1,1)
    m.beam(a,b,.016,0xb99866)
    m.beam(path(i,.93),path(i+1,.93),.007,0x382d24)
    const center:XYZ=[0,.31,0]
    m.planarTriangle(center,b,a,0x281e1b,1)
  }
  for(const s of [-1,1]){
    wire(m,[[.307*s,.04,.205],[.317*s,.13,.245],[.27*s,.30,.244],[.262*s,.38,.195]],.027,0x242126)
    m.box(.288*s,.251,.259,.07,.067,.028,0xa38953)
    m.box(.288*s,.251,.276,.046,.039,.015,0x29262a)
    m.box(.299*s,.124,.264,.05,.024,.014,0xf5c079)
    // Плечевая стропа перекинута сбоку, соединяется с прошитой петлёй.
    wire(m,[[s*.391,.386,.088],[s*.496,.307,.106],[s*.541,.252,.078],[s*.48,.163,.061]],.024,0x37302a)
    drum(m,0,s*.498,.314,.083,.045,.026,steel,clay)
  }
  wire(m,[[-.492,.318,.106],[-.654,.281,.111],[-.737,.113,.276],[-.76,.045,.38],
    [-.59,.036,.513],[-.32,.032,.45],[-.09,.043,.47],[.245,.027,.41],[.38,.103,.38],[.492,.318,.106]],.029,0x766044)
  m.beam([-.56,.038,.51],[-.31,.037,.45],.048,0x332626)
  for(const s of [-1,1]){
    const z=s*.21
    wire(m,[[-.256,.38,z],[-.20,.49,z+.015],[-.137,.542,z+.034],[.093,.568,z+.051],
      [.197,.516,z+.046],[.26,.38,z]],.02,0x34291f)
    m.beam([-.137,.542,z+.034],[.093,.568,z+.051],.028,0x947352)
  }
  // Reinforced gussets, folded side pockets and double stitched webbing.
  for(const sign of [-1,1]){
    const x=sign*.398
    m.box(x,.169,.188,.18,.196,.12,0x64513c)
    m.box(x,.252,.203,.2,.056,.14,0xa48a58)
    m.box(x,.194,.257,.038,.113,.015,0x372f2b)
    m.box(x,.184,.269,.052,.044,.014,steel)
    for(let i=0;i<10;i++)m.box(sign*.236,.06+i*.029,.268,.012,.014,.006,0xd3af79)
    wire(m,[[x,.12,-.16],[x,.29,-.16],[sign*.32,.369,-.14]],.028,0x382820)
  }
  m.box(0,.201,.266,.337,.142,.024,0x8e4629)
  m.box(0,.273,.286,.34,.031,.022,0xbc7740)
  for(const x of [-.118,-.058,.002,.062,.122]){
    m.beam([x-.018,.153,.283],[x+.017,.234,.283],.016,0xf8d996)
  }
  for(const [x,z,h] of [[-.31,-.064,.32],[-.194,.036,.277],[-.093,-.094,.409],[.046,-.074,.34],[.24,.045,.36],[.318,-.092,.272]]){
    drum(m,1,x,.34+h*.5,z,.047,h,0xe73921)
    drum(m,1,x,.34+h*.54,z,.048,.041,0xe7dcb6)
    drum(m,1,x,.34+h*.54+.043,z,.048,.021,0x6e1814)
    drum(m,1,x,.34+h,z,.053,.041,0x9f1f13,hot)
  }
}

function striker(m:Batch){
  drum(m,0,.052,0,0,.041,.092,0x972d19,clay)
  drum(m,0,.011,0,0,.046,.017,enamel,steel)
  drum(m,0,.002,0,0,.036,.004,0x693931,rubber)
  for(const x of [.03,.044,.058,.072])drum(m,0,x,0,0,.043,.005,0x5f241d)
  drum(m,1,.076,-.086,0,.026,.148,rubber)
  drum(m,1,.076,-.157,0,.032,.011,clay,steel)
}

export function createDarkGearVisual(lighting:ReturnType<typeof lightingUniforms>){
  const root=new Group()
  root.name='ShaftRescueKit'
  const bag=equipment(root,'ShaftBag',rescueKit)
  bag.position.set(flareBag.x,lift.bottom+flareBag.height,-flareBag.s)
  bag.rotation.y=flareBag.bagYaw

  const rig=new Group(), activeKit=new Group()
  root.add(activeKit)
  const throwHand=equipment(rig,'RightManipulator',claw,true)
  const arm=equipment(rig,'RightForearm',forearm,true)
  const cap=equipment(rig,'IgnitionCap',striker,true)
  const grip=equipment(cap,'LeftManipulator',claw,true)
  grip.scale.x=-1
  grip.position.set(.076,-.038,0)
  const supportArm=equipment(rig,'LeftForearm',forearm,true)
  const elbow=new Vector3(), down=new Vector3(0,-1,0)
  const stick=equipment(throwHand,'HandLight',redStick,true)
  // Mirror the wrist for right-handed use, then undo the reflection on the printed label.
  rig.scale.x=stick.scale.x=-1
  stick.rotation.y=2*flareLabelAngle
  const barrel=(stick.children[0] as Mesh<BufferGeometry,MeshBasicMaterial>).material
  const palm=(throwHand.children[0] as Mesh<BufferGeometry,MeshBasicMaterial>).material
  const sticks=new Batch()
  redStick(sticks)
  const model=new Group()
  const wrap=new MeshBasicMaterial({vertexColors:true,toneMapped:false})
  sticks.attach(model,wrap)
  const ground=new InstancedMesh((model.children[0] as Mesh).geometry,wrap,maxLights)
  ground.name='GroundFlares'
  ground.frustumCulled=false
  const pose=new Object3D()
  const tips=Array.from({length:maxLights},()=>new Vector3())
  for(const entry of [bag]){
    const mesh=entry.children[0] as Mesh<BufferGeometry,MeshBasicMaterial>
    applyPS1Material(mesh.material,{shaft:true,lighting,colorLevels:46})
  }
  const fire=createFlareFx(lighting.overcast.value), shadow=createShadowVisual()
  activeKit.add(rig,fire.root,...shadow.nodes,ground,shadow.veil)
  const tip=new Vector3()
  let clock=0
  root.visible=false

  function update(camera:PerspectiveCamera,dt:number,g:DarkGear|null,reduced:boolean,lightning=0,showLandingKit=false,_touring=false){
    const {flare,lamps,lampCount}=lighting
    flare.value.w=lampCount.value=0
    const wasActive=root.visible && activeKit.visible
    activeKit.visible=!!g && (g.active || g.equipped || g.lights.length>0)
    root.visible=activeKit.visible || showLandingKit
    const s=-camera.position.z
    bag.visible=(showLandingKit || !!g?.active) && s<63
    if(!g || !activeKit.visible){
      if(wasActive)fire.reset()
      return
    }
    clock+=dt
    const t=reduced ? 0 : clock
    rig.visible=!g.stowed && (g.hasFlare || (!reduced && g.drawDelay>0))
    const burning=g.lit && !g.stowed
    stick.visible=g.hasFlare
    rig.position.copy(camera.position)
    rig.quaternion.copy(camera.quaternion)
    const a=Math.min(1,camera.aspect/.91)
    const life=g.sinceLight
    animateThrow(throwHand,cap,g,camera.aspect,t,reduced)
    supportArm.visible=cap.visible
    if(cap.visible){
      supportArm.position.set(...wrist).multiply(grip.scale).add(grip.position)
        .multiplyScalar(a).applyQuaternion(cap.quaternion).add(cap.position)
      elbow.set(.46*Math.min(1.7,camera.aspect),-.54,-.22).sub(supportArm.position)
      supportArm.scale.set(a,elbow.length()/.4,a)
      supportArm.quaternion.setFromUnitVectors(down,elbow.normalize())
    }
    // Запястье ведёт, основание телескопического манипулятора всегда
    // за обрезом. Поворот кисти не выносит обрубок предплечья в кадр.
    arm.position.set(...wrist).multiplyScalar(a).applyQuaternion(throwHand.quaternion).add(throwHand.position)
    elbow.set(-.49*Math.min(1.7,camera.aspect),-.59,-.14).sub(arm.position)
    arm.scale.set(a,elbow.length()/.4,a)
    arm.quaternion.setFromUnitVectors(down,elbow.normalize())
    const flash=g.lit && !g.recovered && !reduced ? 1-smooth(igniteAt,igniteAt+.21,life) : 0
    barrel.color.setScalar(g.lit ? 1 : .52)
    palm.color.setRGB(g.lit ? 1 : .34,.37+.6*flash,.34+.61*flash)
    if(burning){
      throwHand.localToWorld(tip.set(0,.17,0))
      const shimmer=reduced ? 1 : .97+.034*Math.sin(13*t)+.019*Math.sin(31*t)
      flare.value.set(tip.x,tip.y,tip.z,(shimmer+.69*flash)*1.4)
    }
    let count=0
    for(const light of g.lights){
      const depth=Math.hypot(camera.position.x-light.x,camera.position.y-light.y,s+light.z)
      if(depth>82)continue
      pose.position.set(light.x,light.y,light.z)
      // Вращение вокруг поперечной оси, а не в плоскости экрана.
      pose.rotation.set(light.roll,light.yaw,0,'YXZ')
      pose.scale.setScalar(a+(1-a)*smooth(0,.14,light.age))
      pose.updateMatrix()
      ground.setMatrixAt(count,pose.matrix)
      const end=tips[count].set(0,.17,0).applyMatrix4(pose.matrix)
      const flicker=reduced ? 1 : 1+.067*Math.sin(t*19+count*1.7)
      lamps.value[count].set(end.x,end.y+.16,end.z,1.35*flicker*(1-smooth(flareLifetime-8,flareLifetime,light.age))*(1-smooth(62,82,depth)))
      count++
    }
    lampCount.value=ground.count=count
    ground.visible=count>0
    if(count)ground.instanceMatrix.needsUpdate=true
    if(g.engulf && !g.equipped)fire.reset()
    else fire.update(dt,burning ? tip : null,flare.value.w/1.16,a,reduced,tips,count,g.ignited)
    shadow.update(camera,dt,g,reduced,lighting,lightning)
  }

  function dispose(){
    lighting.flare.value.w=lighting.lampCount.value=0
    shadow.dispose()
    fire.dispose()
    ground.dispose()
    root.traverse(o=>{
      if(o instanceof Mesh){
        o.geometry.dispose()
        o.material.dispose()
      }
    })
    root.clear()
  }
  return {root,update,dispose}
}
