import { Matrix4, MathUtils, Vector3 } from 'three'
import type { RecordMotion } from '../turntable.ts'
import type { VinylRecord } from '../vinyl.ts'
import { receiver, repairShedSite as shed } from '../repairYard.ts'

// Общие размеры для Sculta и кинематики в сцене, в метрах до поворота мастерской.
export const deck={
  pivotX:receiver.x+.061,pivotY:1.011,pivotZ:receiver.z+.148,
  spindleX:receiver.x-.03,spindleZ:receiver.z-.054,grooveY:.975,reach:.234,
}
// Ось диффузоров и неподвижный стык с подвесом совпадают в модели и шейдере.
export const woofer={y:.972,side:.34,seamRadius:.055}
export const wooferZ=receiver.z-shed.z
const {pivotX,pivotY,pivotZ,spindleX,spindleZ,reach}=deck
const pivot=new Vector3(pivotX-shed.x,pivotY,pivotZ-shed.z)
const bearing=Math.atan2(pivotZ-spindleZ,pivotX-spindleX)
const distance=Math.hypot(pivotX-spindleX,pivotZ-spindleZ)

// Пересечение двух окружностей: текущая канавка (144 → 60 мм) и дуга иглы.
// Даже на внутренней дорожке головка не заходит на бумажную этикетку.
function grooveAngle(progress:number) {
  const radius=.144-.084*MathUtils.clamp(progress,0,1)
  return Math.acos((distance**2+reach**2-radius**2)/(2*distance*reach))-bearing
}

export function deckMechanism(){
  const armPose={value:new Matrix4()},coneTravel={value:0}
  const incline=new Matrix4(),origin=new Vector3()
  const rest=.035, raised=.116
  const lifted=.17, aligned=.55, seated=.74
  let yaw=0, tilt=rest, fromYaw=yaw, fromTilt=tilt, start=-Infinity
  let coneTime=0
  let current:VinylRecord|null=null, displayed:VinylRecord|null=null
  function update(time:number,reduced:boolean,record:VinylRecord|null,motion?:RecordMotion){
    if(record!==current){
      current=record
      start=time
      fromYaw=yaw
      fromTilt=tilt
    }
    const age=time-start
    const target=record ? grooveAngle(motion?.progress??0) : 0
    const down=record ? 0 : rest
    if(reduced || age>=seated){
      yaw=target
      tilt=down
      start=-Infinity
    }else{
      // Микролифт сначала поднимает иглу, затем идёт поворот и мягкая посадка.
      yaw=MathUtils.lerp(fromYaw,target,MathUtils.smoothstep(age,lifted,aligned))
      tilt=age<lifted ? MathUtils.lerp(fromTilt,raised,MathUtils.smoothstep(age,0,lifted))
        : MathUtils.lerp(raised,down,MathUtils.smoothstep(age,aligned,seated))
    }
    const pose=armPose.value.makeRotationY(yaw).multiply(incline.makeRotationZ(-tilt))
    pose.setPosition(origin.copy(pivot).applyMatrix4(pose).negate().add(pivot))
    // Видна огибающая баса, а не отдельные колебания: мягкий выход наружу и более медленный возврат.
    const dt=MathUtils.clamp(time-coneTime,0,.1)
    coneTime=time
    if(!record || reduced)coneTravel.value=0
    else {
      const travel=-.00115*MathUtils.smoothstep(motion?.bass??0,.08,.92)
      coneTravel.value=MathUtils.damp(coneTravel.value,travel,travel<coneTravel.value ? 12 : 7,dt)
      if(!travel && Math.abs(coneTravel.value)<.000002)coneTravel.value=0
    }
    // Снимаем диск лишь после отвода головки. Для смены достаточно подъёма.
    if(!displayed || reduced || age>=(record ? lifted : aligned))displayed=record
    return displayed
  }
  update(0,false,null)
  return {armPose,coneTravel,update}
}
