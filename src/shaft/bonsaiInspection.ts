import { Euler, MathUtils, Matrix4, Quaternion, Vector3, type PerspectiveCamera } from 'three'
import { pivotPoint } from './repairYard.ts'
import { deckHeight } from './starter.ts'

export type TreeInspection = 'outside' | 'looking' | 'returning'
type Specimen = Readonly<{x:number,z:number,yaw:number}>
export type InspectionView = { yaw:number; pitch:number }

export function turnInspection(view:InspectionView,dx:number,dy:number,factor:number) {
  view.yaw=MathUtils.clamp(view.yaw-dx*factor,-.27,.27)
  view.pitch=MathUtils.clamp(view.pitch-dy*factor,-.18,.22)
}

// Drag-to-look does not depend on lock support. Only a genuine lock loss means Escape.
export function createInspectionPointer() {
  let captured=false
  return {
    start(locked:boolean){captured=locked},
    lost(locked:boolean){
      const result=captured && !locked
      captured=locked
      return result
    },
  }
}

// Меняем только взгляд и угол объектива: робот остаётся на месте, камера
// не проезжает сквозь ограду и не срывается за край площадки.
export function createBonsaiInspection() {
  const aim = new Matrix4(), facing = new Quaternion(), focus = new Vector3()
  const offset = new Quaternion(), angles = new Euler(0,0,0,'YXZ')
  let amount = 0, yaw = 0, pitch = 0

  function frame(camera:PerspectiveCamera,dt:number,open:boolean,reduced:boolean,tree:Specimen,fov:number,view?:Readonly<InspectionView>) {
    const target = open ? 1 : 0
    const travel = Math.max(0,dt)/(open ? .82 : .54)
    amount = reduced ? target : MathUtils.clamp(target,amount-travel,amount+travel)
    if (!amount) { yaw=pitch=0; return fov }
    const w=MathUtils.smootherstep(amount,0,1)
    const [x,z]=pivotPoint(tree,tree.x-.23,tree.z+.035)
    focus.set(x,deckHeight+1.74,z)
    aim.lookAt(camera.position,focus,camera.up)
    if (open) {
      const response = reduced ? 1 : 1-Math.exp(-Math.max(0,dt)*20)
      yaw = MathUtils.lerp(yaw,view?.yaw??0,response)
      pitch = MathUtils.lerp(pitch,view?.pitch??0,response)
    }
    offset.setFromEuler(angles.set(pitch,yaw,0,'YXZ'))
    camera.quaternion.slerp(facing.setFromRotationMatrix(aim).multiply(offset),w)
    const distance=Math.max(.94,Math.hypot(camera.position.x-x,camera.position.z-z))
    const framing=Math.max(1.04,1.10/Math.max(.63,camera.aspect))
    const lens=MathUtils.clamp(MathUtils.radToDeg(2*Math.atan(framing/distance))+6,59,92)
    return MathUtils.lerp(fov,lens,w)
  }

  return {frame,reset(){amount=yaw=pitch=0},get amount(){return amount}}
}
