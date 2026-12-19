import {
  BoxGeometry, CanvasTexture, CircleGeometry, Group, MathUtils, Matrix4, Mesh,
  MeshBasicMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3, type PerspectiveCamera,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { pivotPoint, repairShedSite } from '../../shaft/repairYard.ts'
import { deckHeight } from '../../shaft/starter.ts'
import { pickerVinyl, recordSlotIndex, vinylSide, type VinylRecord, type VinylSide } from '../../shaft/vinyl.ts'
import { paintRecord, paintSleeve, recordRegions } from '../../shaft/layers/recordPrint.ts'
import { recordShelfSlot } from '../../shaft/recordShelf.ts'
import { recordDeskLightGLSL } from '../../shaft/layers/recordDeskLamp.ts'
import { lightVector } from '../../shaft/layers/taskLights.ts'
import { recordSize, recordSlot } from '../../shaft/vinylPickerLayout.ts'
import { applyPS1Material, type lightingUniforms } from './ps1.ts'

export type RecordPicker = { hovered:string|null, side04?:VinylSide, turn04?:number, touch?:boolean }

const shelf=pickerVinyl.map((_,i)=>{
  const [u,y,v]=recordShelfSlot(i)
  const [x,z]=pivotPoint(repairShedSite,u,v)
  return new Vector3(x,deckHeight+y,z)
})
const spine=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),repairShedSite.yaw-Math.PI/2)
const yawCos=Math.cos(repairShedSite.yaw).toFixed(7),yawSin=Math.sin(repairShedSite.yaw).toFixed(7)
const sleeveSide=.31
const duration=.90

// Пока диск лежит в гараже, бумага освещается тем же небом и уходит в тот же туман,
// что и вся сценка. Ближе к объективу проявляется исходный цвет полиграфии.
function roomMaterial(color:string|number,showcase:{value:number},lighting?:ReturnType<typeof lightingUniforms>) {
  const material=new MeshBasicMaterial({color,toneMapped:false})
  if(lighting){
    applyPS1Material(material,{shaft:true,lighting,colorLevels:46})
    const bake=material.onBeforeCompile
    material.onBeforeCompile=(shader,renderer)=>{
      bake(shader,renderer)
      shader.uniforms.uShowcase=showcase
      shader.fragmentShader='uniform float uShowcase, yardVoltage, homeLight;\n'+recordDeskLightGLSL+shader.fragmentShader
        .replace('#include <colorspace_fragment>',`#include <colorspace_fragment>
          vec3 albumPrint = gl_FragColor.rgb;
          gl_FragColor.rgb = albumPrint * mix(vec3(.30,.34,.36),vec3(.89,.82,.71),yardVoltage);
          vec3 deltaAlbum = vShaft - ${lightVector([repairShedSite.x,deckHeight,repairShedSite.z])};
          vec3 localAlbum = vec3(
            ${yawCos} * deltaAlbum.x - ${yawSin} * deltaAlbum.z,
            deltaAlbum.y,
            ${yawSin} * deltaAlbum.x + ${yawCos} * deltaAlbum.z);
          if(homeLight > .003 && uShowcase < .999) {
            float albumLamp = recordDeskFalloff(localAlbum) * homeLight;
            gl_FragColor.rgb += albumPrint * vec3(.32,.23,.09) * albumLamp;
          }`)
        .replace(
          'gl_FragColor.rgb = floor(gl_FragColor.rgb * uPsxLevels + .5) / uPsxLevels;',
          'gl_FragColor.rgb = mix(floor(gl_FragColor.rgb * uPsxLevels + .5) / uPsxLevels, albumPrint, uShowcase);',
        )
    }
    material.customProgramCacheKey=()=> 'ps1-record-shaft-desk'
  }
  return material
}

// Первый кадр острова не зависит от JPEG. Когда игрок близко к мастерской,
// рисуем бумажный резервный вариант сейчас, фотографию добавляем после загрузки.
function print(material:MeshBasicMaterial,size:number,src:string|undefined,paint:(c:CanvasRenderingContext2D,img:HTMLImageElement|null)=>void) {
  const page=document.createElement('canvas')
  page.width=page.height=size
  const c=page.getContext('2d')
  if(!c)return
  paint(c,null)
  const map=new CanvasTexture(page)
  map.colorSpace=SRGBColorSpace
  material.color.set(0xffffff)
  material.map=map
  material.needsUpdate=true
  if(src){
    const photo=new Image()
    photo.onload=()=>{
      paint(c,photo)
      map.needsUpdate=true
      photo.onload=null
    }
    photo.src=src
    map.addEventListener('dispose',()=>{photo.onload=null})
  }
}

function reverseEdge(a:MeshBasicMaterial,b:MeshBasicMaterial,box:BoxGeometry) {
  const {width,height,depth}=box.parameters
  const edge=new Mesh(new PlaneGeometry(width,height),b)
  edge.name='reverse-edge'
  edge.visible=false
  return {edge, amount:0, show(side:VinylSide,amount:number) {
    if(!amount){edge.visible=false;return}
    const onA=side==='A'
    edge.rotation.y=onA ? 0 : Math.PI
    edge.material=onA ? b : a
    // Обложки одинакового размера. Сдвигаем оборот целиком за основной.
    edge.position.set(-.19*amount,0,(onA ? -1 : 1)*(depth*.5+.001))
    edge.visible=true
  }, dispose() {
    edge.geometry.dispose()
  }}
}

function album(record:VinylRecord,i:number,box:BoxGeometry,circle:CircleGeometry,twoFaces:ReturnType<typeof mergeGeometries>,lighting?:ReturnType<typeof lightingUniforms>) {
  const group=new Group()
  const showcase={value:0}
  group.name='record-'+record.id
  const other=vinylSide(record,'B')
  const coverA=roomMaterial(record.colour,showcase,lighting)
  const discA=roomMaterial(0x212425,showcase,lighting)
  const back=other===record ? null : {
    record:other, cover:roomMaterial(other.colour,showcase,lighting), disc:roomMaterial(other.colour,showcase,lighting),
  }
  // У коробки группа +Z смотрит на игрока, группа -Z несёт вторую обложку.
  const cover=new Mesh(box,back ? [coverA,coverA,coverA,coverA,coverA,back.cover] : coverA)
  cover.name='sleeve'
  const disc=new Mesh(back && twoFaces ? twoFaces : circle,back ? [discA,back.disc] : discA)
  disc.name='vinyl'
  group.add(disc,cover)
  const reverse=back && reverseEdge(coverA,back.cover,box)
  if(reverse)group.add(reverse.edge)
  return {group,coverA,discA,disc,record,back,reverse,showcase,slot:shelf[i].clone(),focus:0}
}

function inkDisc(material:MeshBasicMaterial,record:VinylRecord) {
  const [l,t,r]=recordRegions.vinyl
  print(material,r-l,record.picture ? record.discArt : undefined,(c,img)=>{
    c.save()
    c.translate(-l,-t)
    paintRecord(c,record,img)
    c.restore()
    if(record.side==='B')return
    // Два узких отблеска на дорожках видны даже в полумраке гаража.
    const d=(r-l)/2
    for(const a of [-.42,Math.PI-.42])for(let j=1;j<=6;j++){
      c.beginPath()
      c.arc(d,d,d*.68,a-.026*j,a+.026*j)
      c.lineWidth=d*.58
      c.strokeStyle='#e2e8de0e'
      c.stroke()
    }
  })
}

type Album=ReturnType<typeof album>
// Витрина остаётся в порядке каталога. Только на полке текущий конверт идёт первым.
const shelfIndex=(index:number,front:number)=> index===front ? 0 : index<front ? index+1 : index
const launchTime=(index:number,front:number)=>.18+shelfIndex(index,front)*.03
const flightPhase=(time:number,index:number,front:number)=>MathUtils.clamp((time-launchTime(index,front))/.48,0,1)
const nextFace=(turn:number,side:number)=>{
  const whole=Math.ceil(turn)
  return whole+(whole%2===side ? 0 : 1)
}
const shelfCrossing=(progress:number)=>MathUtils.smoothstep(progress,.24,.76)
function restore(item:Album,stackTurn=0) {
  item.group.position.copy(item.slot)
  item.group.quaternion.copy(spine)
  if(item.back)item.group.rotateY(Math.PI*stackTurn)
  item.group.scale.setScalar(sleeveSide)
  item.disc.position.set(0,0,0)
  item.disc.rotation.z=0
  item.showcase.value=0
  item.focus=0
  if(item.reverse){item.reverse.amount=0;item.reverse.edge.visible=false}
}

export function createRecordFlight(lighting?:ReturnType<typeof lightingUniforms>) {
  const root=new Group()
  root.name='GarageShelfRecords'
  const box=new BoxGeometry(1,1,.008/sleeveSide)
  // На срезе картона видна узкая полоса потёртой печати, не вся обложка.
  const uv=box.getAttribute('uv')
  for(let i=0;i<16;i++)uv.setX(i,.02*uv.getX(i))
  const circle=new CircleGeometry(.472,64)
  // На обеих сторонах диска собственные UV, поэтому надписи на обороте не зеркалятся.
  const faceA=circle.clone().translate(0,0,.0016)
  const faceB=circle.clone().rotateY(Math.PI).translate(0,0,-.0016)
  const twoFaces=mergeGeometries([faceA,faceB],true)
  faceA.dispose()
  faceB.dispose()
  const albums=pickerVinyl.map((record,i)=>album(record,i,box,circle,twoFaces,lighting))
  const reversible=albums.findIndex(item=>item.back!==null)
  for(const item of albums){
    restore(item)
    root.add(item.group)
  }
  const aim=new Matrix4(), facing=new Quaternion(), end=new Vector3()
  let elapsed=0, speed=0, idle=0, startedSleeves=false, startedDiscs=false
  let arrived=0, turn=0, turnTo=0, serial=0
  let preview:number|null=null
  let selected:string|null=null
  let front=0, stackTurn=0
  let slide:{to:number,time:number,turnTo:number}|null=null

  function placeStack(to:number,amount:number){
    const moving=to===front ? reversible : to||front
    const across=shelfCrossing(amount)
    const raised=.32*MathUtils.smoothstep(amount,0,.24)*(1-MathUtils.smoothstep(amount,.76,1))
    for(const [i,item] of albums.entries()){
      item.slot.lerpVectors(shelf[shelfIndex(i,front)],shelf[shelfIndex(i,to)],across)
      // Пропускаем картон над остальными, а не сквозь их корешки.
      if(i===moving)item.slot.y+=raised
    }
  }

  function update(camera:PerspectiveCamera,dt:number,picker:RecordPicker|undefined,reduced:boolean,playing:VinylRecord|null=null) {
    arrived=0
    const distance=camera.position.distanceTo(shelf[4])
    if(!startedSleeves && (distance<6 || picker)){
      startedSleeves=true
      for(const {record,coverA,back} of albums){
        print(coverA,384,record.sleeveArt,(c,img)=>paintSleeve(c,record,img,384))
        if(back)print(back.cover,384,back.record.sleeveArt,(c,img)=>paintSleeve(c,back.record,img,384))
      }
    }
    if(!startedDiscs && picker){
      startedDiscs=true
      for(const {record,discA,back} of albums){
        inkDisc(discA,record)
        if(back)inkDisc(back.disc,back.record)
      }
    }
    if(selected!==(playing?.id ?? null)){
      selected=playing?.id ?? null
      for(const {record,disc} of albums) disc.visible=record.id!==selected
    }

    // Один ход и в обе стороны: при прерывании сохраняем и фазу, и скорость.
    // Интегрируем экспоненту, чтобы разгон не зависел от частоты кадров.
    const wasOpen=elapsed>0, wasInGrid=elapsed===duration, previousFlight=elapsed
    const hadClearedShelf=flightPhase(elapsed,reversible,front)>=.96
    if(reduced){
      elapsed=picker ? duration : 0
      speed=0
    }else{
      const target=picker ? 1 : -1.42
      const ease=-Math.expm1(-24*dt)
      elapsed=MathUtils.clamp(elapsed+target*dt+(speed-target)*ease/24,0,duration)
      speed=elapsed===0 || elapsed===duration ? 0 : MathUtils.lerp(speed,target,ease)
    }
    const next=Math.max(0,recordSlotIndex(playing))
    const playSide=playing?.id==='04' && playing.side==='B' ? 1 : 0
    let stackMoved=false
    // Положение нужной стороны меняем только пока этот конверт в воздухе:
    // угол от полки не влияет на позу у камеры, независимо от просматриваемой стороны.
    if((reduced || (!slide && hadClearedShelf)) && stackTurn!==playSide){
      stackTurn=playSide
      stackMoved=true
    }
    let restTurn=stackTurn
    if(reduced || wasInGrid || elapsed===duration){
      // Все конверты поднялись: можно без скачка поменять их точки возвращения.
      if(slide || front!==next){
        placeStack(next,1)
        front=next
        slide=null
        stackMoved=true
      }
    }else{
      // При раннем выборе или конце трека сначала опускаем конверты на полку.
      // Каждая перестановка поднимает только один, остальным хватает одного шага.
      if(elapsed===0 && !picker && !slide && (front!==next || stackTurn!==playSide)){
        const to=front===next ? front : front ? 0 : next
        const lifted=to===front ? reversible : to||front
        slide={to,time:0,turnTo:lifted===reversible ? playSide : stackTurn}
      }
      if(slide){
        slide.time+=dt
        const progress=Math.min(1,slide.time/.36)
        placeStack(slide.to,progress)
        // Поворачиваем конверт уже над соседями (подняли — повернули — поставили).
        restTurn=MathUtils.lerp(stackTurn,slide.turnTo,shelfCrossing(progress))
        stackMoved=true
        if(progress===1){
          front=slide.to
          stackTurn=restTurn
          slide=null
        }
      }
    }
    if(elapsed===0){
      turn=turnTo=restTurn
      preview=null
      serial=0
      if(wasOpen || stackMoved)for(const item of albums)restore(item,restTurn)
      return
    }
    if(!reduced)idle+=dt

    // Считаем полуобороты без сброса в диапазон 0..1: B → A продолжает A → B.
    // Счётчик от интерфейса сохраняет даже два клика, пришедшие в один кадр.
    const clearShelf=launchTime(reversible,front)+.48*.40
    if(picker){
      const face=picker.side04==='B' ? 1 : 0
      const clicks=picker.turn04 ?? serial
      if(preview===null || clicks<serial){
        const openingFace=(face+clicks)%2
        turnTo=nextFace(turn,openingFace)+clicks
      }else if(clicks>serial)turnTo+=clicks-serial
      else if(preview!==face)turnTo=nextFace(turnTo,face)
      preview=face
      serial=clicks
      const clearTime=previousFlight>=clearShelf ? dt : Math.min(dt,Math.max(0,elapsed-clearShelf))
      turn=reduced ? turnTo : Math.min(turnTo,turn+clearTime/.54)
    }else{
      // Доворачиваем вперёд до играющей стороны ещё над соседями.
      // Движение камеры и посадка идут по прежней шкале времени.
      const shelfFace=restTurn>=.5 ? 1 : 0
      if(preview!==null){
        turnTo=nextFace(previousFlight>=clearShelf ? turnTo : turn,shelfFace)
        preview=null
        serial=0
      }else if(turnTo%2!==shelfFace)turnTo=nextFace(turnTo,shelfFace)
      const secondsLeft=Math.max(0,(previousFlight-clearShelf)/1.42)
      const pace=Math.max(1/.54,(turnTo-turn)/Math.max(.001,secondsLeft))
      turn=elapsed<=clearShelf && dt>0 ? turnTo : Math.min(turnTo,turn+dt*pace)
    }
    const completed=Math.floor(turn)
    const flipped=Math.PI*(completed+MathUtils.smootherstep(turn-completed,0,1))

    // Камера уже получила yaw/pitch игрока; меняем только её кадр, не ввод.
    aim.lookAt(camera.position,shelf[4],camera.up)
    camera.quaternion.slerp(facing.setFromRotationMatrix(aim),MathUtils.smootherstep(elapsed,0,.34))
    // Если игрок вплотную к полке, разложить конверты ближе, не за её кромкой.
    const depth=MathUtils.clamp(distance*.53,.18,.56)
    const aperture=2*Math.tan(MathUtils.degToRad(camera.fov/2))/camera.zoom
    const h=depth*aperture
    const aspect=camera.aspect

    const side=h*recordSize(aspect)
    for(const [i,item] of albums.entries()){
      const {group,disc,record,showcase,slot}=item
      const takeoff=flightPhase(elapsed,i,front)
      if(!takeoff){
        restore(item,restTurn)
        continue
      }
      const f=MathUtils.smootherstep(takeoff,.15,1)
      const lift=.12*MathUtils.smootherstep(takeoff,0,.24)*(1-MathUtils.smootherstep(takeoff,.24,.9))
      // DOM-рамка становится видимой только у конверта, уже почти занявшего своё место в кадре.
      if(picker && takeoff>=.97)arrived|=1<<i
      const interested=picker?.hovered===record.id
      const over=interested && disc.visible ? 1 : 0
      item.focus=reduced ? over : MathUtils.damp(item.focus,over,16,dt)
      const phase=idle*1.12+i*2.35
      const sway=reduced ? 0 : Math.sin(phase)
      const [x,y]=recordSlot(i,aspect)
      end.set((x-.5)*aspect*h,(.5-y)*h+side*sway*.013,-depth)
        .applyQuaternion(camera.quaternion).add(camera.position)
      group.position.lerpVectors(slot,end,f)
      group.position.y+=lift
      group.quaternion.slerpQuaternions(spine,camera.quaternion,f)
      const flipVisibility=MathUtils.smootherstep(takeoff,.40,.96)
      const rocking=item.back && !reduced ? Math.sin(idle*1.35)*.067*flipVisibility : 0
      const twist=item.back ? flipped+rocking : 0
      group.rotateY((.045*(1-i%3)+sway*.022)*f+twist)
      group.rotateZ((.015*Math.sin(i*4)+sway*.011)*f)
      group.scale.setScalar(MathUtils.lerp(sleeveSide,side,f))
      showcase.value=MathUtils.smoothstep(f,.15,.96)
      const extension=Math.min(.33,.077+Math.max(0,aspect-.8)*.36)
      const pull=item.back ? item.focus*(.19+extension) : .19+item.focus*extension
      // Диск убирается в конверт ещё на лету; на полку садится закрытый конверт.
      const drawer=MathUtils.smootherstep(takeoff,.52,1)
      const tuck=item.back ? 1-.64*Math.sin(flipped)**2 : 1
      disc.position.x=drawer*pull*tuck
      disc.rotation.z=-drawer*item.focus*.26
      if(item.reverse){
        // Полоска только под стоящим лицом, никогда посередине A/B-переворота.
        const turning=turn<turnTo
        const ready=!!picker && takeoff>=.97
        const target=ready && !turning ? interested ? 1 : picker.touch ? .88 : 0 : 0
        item.reverse.amount=reduced || turning ? target : MathUtils.damp(item.reverse.amount,target,18,dt)
        const amount=drawer*item.reverse.amount
        item.reverse.show(completed%2 ? 'B' : 'A',amount>.063 ? amount : 0)
      }
    }
  }

  function dispose() {
    for(const {coverA,discA,back} of albums)for(const material of [coverA,discA,back?.cover,back?.disc]){
      material?.map?.dispose()
      material?.dispose()
    }
    for(const {reverse} of albums)reverse?.dispose()
    box.dispose()
    circle.dispose()
    twoFaces?.dispose()
    root.clear()
  }
  return {root,update,dispose,get inFlight(){return elapsed>0},get arrived(){return arrived},get settledFlip(){return preview!==null && turn>=turnTo ? serial : 0}}
}
