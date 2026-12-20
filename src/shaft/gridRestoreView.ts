import type { XYZ } from './batch.ts'
import { restoreTravelSeconds } from './gridTimeline.ts'

type View = { eye: XYZ; target: XYZ; fov: number }
const islandSide: View = { eye: [38, 13, -24], target: [27, 5.4, 8], fov: 57 }
const tallFrame = { eye: [33.7, 18.2, -28.3], target: [20.4, 6.5, 9.3] } satisfies Pick<View, 'eye' | 'target'>

const houseWide: View={eye:[27.5,4.75,-8.6],target:[25,1.92,.68],fov:51}
const houseTall: View={eye:[26.9,5.25,-8.9],target:[25,1.98,.75],fov:63}
function blend(a:XYZ,b:XYZ,t:number):XYZ{return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}

export function gridRestoreView(active:boolean,reduced:boolean,aspect:number,age=0):View|null {
  if(!active||reduced)return null
  const landscape=aspect>=1.22
  const wide=landscape?islandSide:{...tallFrame,fov:Math.max(61,2*Math.atan(.40/Math.max(.25,aspect))*180/Math.PI)}
  const progress=Math.min(1,Math.max(0,(age-restoreTravelSeconds-.03)/1.72))
  if(progress===0)return wide
  const close=landscape?houseWide:houseTall
  if(progress===1)return close
  const t=progress*progress*(3-2*progress)
  // Cross the lintel above its 6.56 m crown before dropping inside the courtyard.
  const eye=blend(wide.eye,close.eye,t)
  eye[1]+=3.4*Math.sin(Math.PI*t)
  return {eye,target:blend(wide.target,close.target,t),fov:wide.fov+(close.fov-wide.fov)*t}
}
