import { MathUtils, Matrix4, Quaternion, Vector3, type PerspectiveCamera } from 'three'
import { pivotPoint } from './repairYard.ts'
import { deckHeight } from './starter.ts'

export type TreeInspection = 'outside' | 'looking' | 'returning'
type Specimen = Readonly<{x:number,z:number,yaw:number}>

// Меняем только взгляд и угол объектива: робот остаётся на месте, камера
// не проезжает сквозь ограду и не срывается за край площадки.
export function createBonsaiInspection() {
  const aim = new Matrix4(), facing = new Quaternion(), focus = new Vector3()
  let amount = 0

  function frame(camera:PerspectiveCamera,dt:number,open:boolean,reduced:boolean,tree:Specimen,fov:number) {
    const target = open ? 1 : 0
    const travel = Math.max(0,dt)/(open ? .82 : .54)
    amount = reduced ? target : MathUtils.clamp(target,amount-travel,amount+travel)
    if (!amount) return fov
    const w=MathUtils.smootherstep(amount,0,1)
    const [x,z]=pivotPoint(tree,tree.x-.23,tree.z+.035)
    focus.set(x,deckHeight+1.74,z)
    aim.lookAt(camera.position,focus,camera.up)
    camera.quaternion.slerp(facing.setFromRotationMatrix(aim),w)
    const distance=Math.max(.94,Math.hypot(camera.position.x-x,camera.position.z-z))
    const framing=Math.max(1.04,1.10/Math.max(.63,camera.aspect))
    const lens=MathUtils.clamp(MathUtils.radToDeg(2*Math.atan(framing/distance))+6,59,92)
    return MathUtils.lerp(fov,lens,w)
  }

  return {frame,reset(){amount=0},get amount(){return amount}}
}
