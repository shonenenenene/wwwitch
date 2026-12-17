import {
  BufferGeometry, Group, InstancedMesh, Object3D,
  Mesh, MeshBasicMaterial,
  Vector3, type PerspectiveCamera,
} from 'three'
import { Batch, type XYZ } from './batch.ts'
import { drum, wire } from './layers/machinery.ts'
import { drawTime, igniteAt, maxLights, releasePose, strikeAt, swingTime, flareBag, flareGate, type DarkGear } from './darkGear.ts'
import { createFlareFx, redStick } from './flareFx.ts'
import { createShadowVisual } from './shadowFx.ts'
import { lift, smooth } from './route.ts'
import { applyPS1Material, type lightingUniforms } from '../components/Scene/ps1.ts'

const tau=Math.PI*2
const iron=0x30353a, rubber=0x16161b, clay=0x945540, steel=0x898273, enamel=0xd6c197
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

function barrier(m:Batch){
  m.box(1.82,0,0,3.64,.211,.072,0x262522)
  for(let i=0;i<17;i++){
    const u=.068+.208*i
    m.quad([u,-.091,.037],[u+.105,-.091,.037],[u+.184,.091,.037],[u+.079,.091,.037],0xd18d32)
  }
  for(const x of [.1,1.82,3.55]){
    m.box(x,0,.055,.1,.152,.025,iron)
    m.box(x,0,.073,.064,.109,.015,hot)
  }
  drum(m,2,0,0,0,.135,.195,iron,steel)
}

// Рабочие манипуляторы собраны из тех же тусклых сплавов, что и гараж.
const wrist:XYZ=[-.04,-.071,.014]
function forearm(m:Batch){
  m.box(0,-.2,0,.052,.4,.047,0x522f2a)
  m.box(-.023,-.235,.021,.027,.328,.017,0x393338)
  m.box(-.017,-.244,.031,.007,.302,.005,0xd18d56)
  m.box(.019,-.232,.026,.008,.288,.012,0x8e5e46)
  m.box(-.034,-.2,-.009,.013,.34,.018,0x953c28)
  m.box(.03,-.21,.012,.011,.323,.012,0x251f20)
  for(let i=0;i<3;i++){
    drum(m,1,0,-.063-i*.016,0,.052,.012,i===1 ? clay : rubber)
  }
}
function claw(m:Batch){
  m.box(-.041,-.052,.041,.045,.086,.038,0x62362d)
  for(let i=0;i<3;i++)m.box(-.041,-.032-i*.017,.062,.032,.006,.003,0x241e1c)
  drum(m,0,...wrist,.039,.079,rubber,0x98472a)
  for(let i=0;i<4;i++){
    const y=-.03-i*.024
    m.box(-.028,y,0,.038,.021,.076,0x964c39)
    m.box(0,y,.031,.047,.021,.026,0x56372d)
    m.box(.022,y,.022,.021,.019,.039,0x252327)
    drum(m,2,-.032,y,.041,.005,.006,iron,enamel)
    m.box(-.006,y,.045,.02,.004,.002,i===0 ? enamel : clay)
    m.box(.012,y,.033,.026,.014,.028,0x774031)
  }
  m.beam([-.048,-.068,0],[.029,-.05,-.023],.016,iron)
  m.beam([.029,-.05,-.023],[.028,-.009,-.016],.018,0x98462e)
}

export function createDarkGearVisual(lighting:ReturnType<typeof lightingUniforms>){
  const root=new Group()
  root.name='ShaftRescueKit'
  const bag=equipment(root,'ShaftBag',rescueKit)
  const gate=equipment(root,'ShaftBarrier',barrier)
  bag.position.set(flareBag.x,lift.bottom+flareBag.height,-flareBag.s)
  bag.rotation.y=-1.42
  gate.position.set(-1.82,lift.bottom+1,-flareGate)

  const rig=new Group(), activeKit=new Group()
  root.add(activeKit)
  const left=equipment(rig,'LeftManipulator',claw,true)
  const arm=equipment(rig,'LeftForearm',forearm,true)
  const elbow=new Vector3(), down=new Vector3(0,-1,0)
  const stick=equipment(left,'HandLight',redStick,true)
  const barrel=(stick.children[0] as Mesh<BufferGeometry,MeshBasicMaterial>).material
  const palm=(left.children[0] as Mesh<BufferGeometry,MeshBasicMaterial>).material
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
  for(const entry of [bag,gate]){
    const mesh=entry.children[0] as Mesh<BufferGeometry,MeshBasicMaterial>
    applyPS1Material(mesh.material,{shaft:true,lighting,colorLevels:46})
  }
  const fire=createFlareFx(lighting.overcast.value), shadow=createShadowVisual()
  activeKit.add(rig,fire.root,shadow.root,ground,shadow.veil)
  const tip=new Vector3()
  let clock=0
  root.visible=false

  function update(camera:PerspectiveCamera,dt:number,g:DarkGear|null,reduced:boolean,lightning=0,showLandingKit=false,touring=false){
    const {flare,lamps,lampCount}=lighting
    flare.value.w=lampCount.value=0
    const wasActive=root.visible && activeKit.visible
    activeKit.visible=!!g?.active
    root.visible=activeKit.visible || showLandingKit
    const s=-camera.position.z
    bag.visible=s<63
    gate.visible=s<80
    if(!g?.active){
      if(wasActive)fire.reset()
      gate.rotation.z=touring ? smooth(42,47,s)*Math.PI*.5 : 0
      return
    }
    clock+=dt
    const t=reduced ? 0 : clock
    gate.rotation.z=g.equipped ? smooth(0,reduced ? .001 : .77,g.sincePickup)*Math.PI*.5 : 0
    rig.visible=g.hasFlare || (!reduced && g.drawDelay>0)
    stick.visible=g.hasFlare
    rig.position.copy(camera.position)
    rig.quaternion.copy(camera.quaternion)
    const a=Math.min(1,camera.aspect/.91)
    // Чирканье о левый бок — короткое движение в нижнем углу. При
    // подборе с пола светоч уже горит и без паузы выходит в рабочую позу.
    const life=g.sinceLight
    const sway=reduced ? 0 : Math.sin(t*2.7)*.004
    const pull=smooth(0,1,g.charge)*(reduced ? .24 : 1)
    const strike=smooth(strikeAt,igniteAt,life)
    const rise=reduced ? 1 : g.recovered ? smooth(0,.39,life) : smooth(.35,.68,life)
    const restX=-.254*Math.min(1.7,camera.aspect)-.011*a*pull
    const restY=.069+.073*(1-a)-sway+.042*pull
    const lowX=g.recovered ? -.29*a : restX-a*(.013+.113*strike)
    const lowY=g.recovered ? -.72 : -.59+.269*smooth(0,strikeAt,life)-.025*strike
    const lowTwist=g.recovered ? -1.02 : -1.39-.31*strike
    const handX=lowX+(restX-lowX)*rise
    const handY=lowY+(restY-lowY)*rise+.012*Math.sin(Math.PI*rise)
    const twist=lowTwist+(-.735+.48*pull-lowTwist)*rise+sway*1.6

    // Небольшой подъём перед движением вперёд. После отделения огня
    // пустая кисть ещё проходит часть дуги и только затем уходит за кадр.
    const loose=g.drawDelay>0
    const phase=loose ? 1 : g.swing ? 1-g.swing/swingTime : 0
    const liftArm=reduced ? 0 : Math.sin(Math.PI*Math.min(1,phase/.81))
    const reach=reduced ? 0 : smooth(.25,1,phase)
    const elapsed=loose ? drawTime-g.drawDelay : 0
    const through=smooth(0,.12,elapsed)
    const retract=smooth(.056,drawTime,elapsed)
    const release=releasePose
    const pitch=-.19+.29*pull
    const turn=.09+.37*pull
    left.scale.setScalar(a)
    left.position.set(
      handX+(release.x-handX)*reach+a*(-.018*liftArm+.042*through-.16*retract),
      handY+(release.y-handY)*reach+.056*liftArm-.051*through-.68*retract,
      -.55+(.031*pull-.014*liftArm)*(1-reach)+(release.z+.55)*reach-.058*through+.162*retract)
    left.rotation.set(
      pitch+(release.phase-pitch)*reach+.10*liftArm-.23*through+.5*retract,
      turn+(release.turn-turn)*reach+.16*retract,
      twist*(1-reach)+.15*liftArm-.43*through,'YXZ')
    // Запястье ведёт, основание телескопического манипулятора всегда
    // за обрезом. Поворот кисти не выносит обрубок предплечья в кадр.
    arm.position.set(...wrist).multiplyScalar(a).applyQuaternion(left.quaternion).add(left.position)
    elbow.set(-.49*Math.min(1.7,camera.aspect),-.59,-.14).sub(arm.position)
    arm.scale.set(a,elbow.length()/.4,a)
    arm.quaternion.setFromUnitVectors(down,elbow.normalize())
    const flash=g.lit && !g.recovered && !reduced ? 1-smooth(igniteAt,igniteAt+.21,life) : 0
    barrel.color.setScalar(g.lit ? 1 : .16)
    palm.color.setRGB(g.lit ? 1 : .34,.37+.6*flash,.34+.61*flash)
    if(g.lit){
      left.localToWorld(tip.set(0,.17,0))
      const shimmer=reduced ? 1 : .97+.034*Math.sin(13*t)+.019*Math.sin(31*t)
      flare.value.set(tip.x,tip.y,tip.z,(shimmer+.69*flash)*1.16)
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
      lamps.value[count].set(end.x,end.y+.16,end.z,1.14*flicker*(1-smooth(62,82,depth)))
      count++
    }
    lampCount.value=ground.count=count
    ground.visible=count>0
    if(count)ground.instanceMatrix.needsUpdate=true
    if(g.engulf && !g.equipped)fire.reset()
    else fire.update(dt,g.lit ? tip : null,flare.value.w/1.16,a,reduced,tips,count,g.ignited)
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
