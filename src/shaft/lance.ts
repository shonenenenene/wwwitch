import { Matrix4, Quaternion, Vector3, type PerspectiveCamera } from 'three'
import { routeAt, smooth } from './route.ts'
import type { Weather } from './journey.ts'

// Use the same twenty-sided shell for the fracture field and the concrete.
export const drum={x:11,z:-303,radius:17,sides:20,floor:routeAt(303).y}
export function drumFace(x:number){
  const step=Math.PI*2/drum.sides
  const theta=step*(Math.floor(Math.asin((x-drum.x)/drum.radius)/step)+.5)
  return drum.z+(drum.radius*Math.cos(step*.5)-(x-drum.x)*Math.sin(theta))/Math.cos(theta)
}
export const impact=new Vector3(3.5,drum.floor+15.2,drumFace(3.5))
export const shaftAxis=new Vector3(-.8,.6,.018).normalize()
export const forkOffset=new Vector3(shaftAxis.y,-shaftAxis.x,0).normalize().multiplyScalar(2.84)
export const punctures=[-1,1].map(sign=>{
  const p=impact.clone().addScaledVector(forkOffset,sign)
  p.z=drumFace(p.x)
  return p
})
export const lanceLength=98
export const lanceTip=impact.clone().addScaledVector(shaftAxis,lanceLength)
export const lookSeconds=4.65
export const canLook=(s:number)=>s>=276.7 && s<=285.4
export const lookPrompt='E · Взглянуть'

export function lightLance(w:Weather,age:number,reduced:boolean){
  if(age<0 || age>lookSeconds)return
  w.storm=null
  w.bolt=0
  if(reduced){
    w.flash=1.28*smooth(0,.35,age)*(1-smooth(4.12,lookSeconds,age))
    return
  }
  const second=age>=2.46,elapsed=age-(second?2.46:.91)
  const glow=smooth(.6,1.04,age)*(1-smooth(3.43,4.27,age))
  const strike=smooth(0,.08,elapsed)*(1-smooth(.22,1.38,elapsed))
  w.flash=.68*glow+1.12*strike
  if(elapsed<0||elapsed>1.38)return
  w.storm={id:second?-715:-714,age:elapsed,bearing:second?-.22:.17,strength:1.26}
  w.bolt=smooth(0,.06,elapsed)*(1-smooth(.18,.61,elapsed))
}

// Only rotate the lens, keeping the player's feet and the camera on the ramp.
export function createLanceLook(){
  const head=new Vector3(),tip=new Vector3(),forward=new Vector3(),side=new Vector3(),up=new Vector3()
  const matrix=new Matrix4(),aim=new Quaternion(),vertical=new Vector3(0,1,0)
  return (camera:PerspectiveCamera,age:number,reduced:boolean,baseFov:number)=>{
    if(age<0)return baseFov
    const weight=reduced?1:smooth(0,.84,age)*(1-smooth(3.76,lookSeconds,age))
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
    camera.quaternion.slerp(aim,weight)
    // Reserve room for both impact rims, including when standing at the ramp edge.
    let extent=0
    for(const point of [lanceTip,...punctures]){
      head.subVectors(point,camera.position)
      const pad=point===lanceTip?2:1.55
      const width=(Math.abs(head.dot(side))+pad)/camera.aspect
      extent=Math.max(extent,Math.max(width,Math.abs(head.dot(up))+pad)/-head.dot(forward))
    }
    const fit=2*Math.atan(extent*1.14)*180/Math.PI
    return baseFov+(Math.max(33,fit)-baseFov)*weight
  }
}
