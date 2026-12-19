import type { Batch, XYZ } from './batch.ts'
import { turned, tube } from './forms.ts'

export const shell=0xe0e4db, ceramic=0xb3bdb9, joint=0x20272b, graphite=0x393e42, steel=0x828e8e
const tendon=0xaf5933, pilot=0x95f6e5
export const wrist:XYZ=[-.063,-.072,.043]

export function upperArm(m:Batch){
  const a:XYZ=[0,0,0],b:XYZ=[0,-.4,0]
  tube(m,a,b,.052,joint)
  tube(m,[-.068,0,0],[.068,0,0],.061,graphite,.061,12)
  tube(m,[-.071,0,0],[.071,0,0],.037,steel,.037,10)
  turned(m,a,b,[[.13,.052],[.22,.066],[.76,.083],[.96,.081],[1,.049]],ceramic)
}

// All tools share the same wrist socket. The telescoping forearm ends at
// y=-.4; only the axial length changes as the elbow leaves the field of view.
export function forearm(m:Batch){
  const elbow:XYZ=[0,-.4,0],socket:XYZ=[0,0,0]
  turned(m,elbow,socket,[[0,0],[0,.055],[.14,.058],[.52,.045],[.88,.031],[1,.025],[1,0]],joint,14)
  for(const s of [-1,1]){
    tube(m,[s*.034,-.335,.032],[s*.022,-.048,.025],.013,steel,.006)
    tube(m,[s*.034,-.324,.035],[s*.029,-.187,.033],.014,graphite,.011)
    tube(m,[s*.019,-.331,.049],[s*.011,-.049,.029],.005,s===1?tendon:ceramic,.003)
    // Tapered, split outer shells leave the actuator rods exposed.
    const a=s===1?.79:-2.77
    turned(m,elbow,socket,[[.048,.051],[.074,.066],[.136,.069],[.38,.064],[.63,.052],
      [.776,.044],[.804,.035]],shell,9,a,a+1.98)
    turned(m,elbow,socket,[[.145,.069],[.174,.069]],graphite,9,a,a+1.98)
    turned(m,elbow,socket,[[.64,.053],[.671,.052]],ceramic,9,a,a+1.98)
    turned(m,elbow,socket,[[.31,.069],[.46,.064],[.54,.06]],graphite,2,a+.24,a+.35)
  }
  for(const [t,r,col] of [[.06,.062,steel],[.812,.039,steel],[.852,.041,graphite],
    [.88,.04,ceramic],[.911,.04,joint],[.942,.038,steel]]){
    turned(m,elbow,socket,[[t-.011,r-.009],[t,r],[t+.014,r],[t+.021,r-.009]],col,14)
  }
  turned(m,elbow,socket,[[.884,.0408],[.9,.0408]],pilot,6,-.52,.52)
}

export function claw(m:Batch,open=0){
  clawPalm(m);clawFingers(m,open);clawThumb(m,open)
}

export function clawPalm(m:Batch){
  const knuckles:XYZ=[-.04,-.059,-.027]
  turned(m,wrist,knuckles,[[-.33,0],[-.2,.022,.03],[0,.026,.037],[.55,.024,.05],
    [.91,.02,.048],[1,.014,.042],[1,0]],joint,12)
  // Ceramic metacarpal shield and the four knuckle-slide tracks.
  const heel:XYZ=[-.069,-.075,.046],back:XYZ=[-.052,-.06,-.02]
  turned(m,heel,back,[[0,0],[.09,.023,.027],[.29,.025,.038],[.73,.021,.049],
    [.94,.016,.045],[1,.009,.038],[1,0]],shell,10)
  for(let i=0;i<4;i++){
    const y=-.029-i*.023
    const a:XYZ=[-.082,-.071+(1.5-i)*.016,.031],b:XYZ=[-.061,y,-.022]
    tube(m,a,b,.005,graphite,.009,6)
    tube(m,[a[0]-.002,a[1],a[2]],[-.065,y,-.016],.0035,ceramic,.006,6)
  }
  tube(m,[-.096,-.071,.029],[-.061,-.071,.029],.021,graphite,.023,12)
  tube(m,[-.097,-.071,.029],[-.099,-.071,.029],.015,steel,.014,12)
  tube(m,[-.1,-.071,.029],[-.101,-.071,.029],.008,pilot)
}

function knuckle(m:Batch,[x,y,z]:XYZ,r:number){
  tube(m,[x,y-r,z],[x,y+r,z],r,joint,r,9)
  for(const s of [-1,1])tube(m,[x,y+s*r,z],[x,y+s*r*1.07,z],r*.56,steel,r*.44,6)
}
function digit(m:Batch,points:XYZ[],r:number){
  for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j],last=j===points.length-1
    knuckle(m,a,r*.94)
    tube(m,a,b,r*.69,graphite,r*.65)
    turned(m,a,b,[[.17,r*.74],[.24,r*1.06],[.44,r*1.07],
      [last?.88:.75,r*.93],[last?1:.84,r*.64]],j===2?ceramic:shell,8)
    if(last)tube(m,b,[b[0]+(b[0]-a[0])*.13,b[1],b[2]+(b[2]-a[2])*.13],r*.73,joint,r*.58)
    r*=.91
  }
}

// open=0 wraps around the tool's local Y axis. Opening also extends the
// middle and distal phalanges and fans the fingertips apart.
export function clawFingers(m:Batch,open=0,triggerTravel?:number){
  for(let i=0;i<4;i++){
    const y=-.03-.023*i,short=i===3?.84:1
    const spread=(1.5-i)*.014*open
    const points:XYZ[]=[[-.043,y,-.021]]
    if(i===0&&triggerTravel!==undefined){
      // In blower mode the index reaches around the guard first; only its
      // distal hinges curl towards the squeezed trigger. The other digits
      // remain wrapped around the rubber grip.
      points.push([-.022,-.036,-.052+.18*triggerTravel],[.001,-.043,-.077+.53*triggerTravel],
        [.016,-.048,-.081+.80*triggerTravel],[.012,-.048,-.071+triggerTravel])
      digit(m,points,.0118)
      continue
    }
    const lengths=[.043,.033,.027,.02],angles=[-.48,.41,1.31,2.25]
    for(let j=0;j<4;j++){
      const [x,,z]=points[j],angle=angles[j]*(1-open)+(-1.06+.21*j)*open
      const length=lengths[j]*(1-open*(1-short))
      points.push([x+length*Math.cos(angle),y+spread*(j+1)*.25,z+length*Math.sin(angle)])
    }
    digit(m,points,.0118*(i===3?.87:1))
  }
}

export function clawThumb(m:Batch,open=0){
  digit(m,[[-.046,-.074,.04],[-.019,-.051+.015*open,.048+.007*open],
    [.016,-.034+.033*open,.042+.02*open],[.037,-.029+.049*open,.021+.039*open]],.016)
}
