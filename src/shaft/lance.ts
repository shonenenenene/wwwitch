import { Matrix4, Quaternion, Vector3, type PerspectiveCamera } from 'three'
import { routeAt, smooth } from './route.ts'
import type { Weather } from './journey.ts'
import { lookSeconds } from './lanceCue.ts'
export { canLook, lookPrompt, lookSeconds } from './lanceCue.ts'

// Use the same twenty-sided shell for the fracture field and the concrete.
export const drum={x:11,z:-303,radius:17,sides:20,floor:routeAt(303).y}
export function drumFace(x:number){
  const step=Math.PI*2/drum.sides
  const theta=step*(Math.floor(Math.asin((x-drum.x)/drum.radius)/step)+.5)
  return drum.z+(drum.radius*Math.cos(step*.5)-(x-drum.x)*Math.sin(theta))/Math.cos(theta)
}
export const impact=new Vector3(3.5,drum.floor+15.2,drumFace(3.5))
export const shaftAxis=new Vector3(-.8,.6,.018).normalize()
export const forkOffset=new Vector3(shaftAxis.y,-shaftAxis.x,0).normalize().multiplyScalar(3.48)
export const punctures=[-1,1].map(sign=>{
  const p=impact.clone().addScaledVector(forkOffset,sign)
  p.z=drumFace(p.x)
  return p
})
export const lanceLength=164
export const lanceTip=impact.clone().addScaledVector(shaftAxis,lanceLength)

export function lightLance(w:Weather,age:number,reduced:boolean){
  if(age<0 || age>lookSeconds)return
  w.storm=null
  w.bolt=0
  if(reduced){
    w.flash=1.28*smooth(0,.35,age)*(1-smooth(5.45,lookSeconds,age))
    return
  }
  const second=age>=3.34,elapsed=age-(second?3.34:1.12)
  const glow=smooth(.7,1.2,age)*(1-smooth(4.89,5.86,age))
  const strike=smooth(0,.08,elapsed)*(1-smooth(.22,1.38,elapsed))
  w.flash=.71*glow+(second?1.4:1.06)*strike
  if(elapsed<0||elapsed>1.38)return
  w.storm={id:second?-715:-714,age:elapsed,bearing:second?-.22:.17,strength:1.26}
  w.bolt=smooth(0,.06,elapsed)*(1-smooth(.25,.82,elapsed))
}

// Only rotate the lens, keeping the player's feet and the camera on the ramp.
export function createLanceLook(){
  const head=new Vector3(),tip=new Vector3(),forward=new Vector3(),side=new Vector3(),up=new Vector3()
  const focus=new Quaternion(),detail=new Vector3(),targets=[lanceTip,...punctures]
  const matrix=new Matrix4(),aim=new Quaternion(),vertical=new Vector3(0,1,0)
  return (camera:PerspectiveCamera,age:number,reduced:boolean,baseFov:number)=>{
    if(age<0)return baseFov
    const weight=reduced?1:smooth(0,1.1,age)*(1-smooth(5.02,lookSeconds,age))
    head.subVectors(impact,camera.position).normalize()
    tip.subVectors(lanceTip,camera.position).normalize()
    forward.addVectors(head,tip).normalize()
    side.crossVectors(forward,vertical).normalize()
    up.crossVectors(side,forward)
    const span=Math.atan2(tip.dot(up),tip.dot(side))
    // In a narrow viewport align the long axis with the diagonal of the frame.
    const roll=span-Math.atan2(.89,-camera.aspect)
    side.applyAxisAngle(forward,-roll)
    up.crossVectors(side,forward)
    matrix.makeBasis(side,up,forward.negate())
    aim.setFromRotationMatrix(matrix)
    // Start on the fracture field. Tilt along the blades to the second
    // flash, then leave a slow optical pullback before restoring the view.
    const open=reduced?1:smooth(1.37,3.92,age)
    detail.copy(impact).addScaledVector(shaftAxis,3.6+age*.37)
    matrix.lookAt(camera.position,detail,vertical)
    focus.setFromRotationMatrix(matrix).slerp(aim,open)
    camera.quaternion.slerp(focus,weight)
    // Reserve room for both impact rims, including when standing at the ramp edge.
    let extent=0
    for(const point of targets){
      head.subVectors(point,camera.position)
      const pad=point===lanceTip?2:1.55
      const width=(Math.abs(head.dot(side))+pad)/camera.aspect
      extent=Math.max(extent,Math.max(width,Math.abs(head.dot(up))+pad)/-head.dot(forward))
    }
    const fit=2*Math.atan(extent*1.14)*180/Math.PI
    const close=2*Math.atan(7.65/(Math.min(camera.aspect,1)*camera.position.distanceTo(detail)))*180/Math.PI
    const pullback=reduced?1:.96+.05*smooth(3.65,5.13,age)
    return baseFov+((1-open)*close+open*Math.max(33,fit)*pullback-baseFov)*weight
  }
}
