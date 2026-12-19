import { Vector3 } from 'three'
import type { Batch, XYZ } from '../batch.ts'
import { dark, drum, iron, steel, wire } from './machinery.ts'
import { repairShedSite as shed } from '../repairYard.ts'
import { lightVector } from './taskLights.ts'

// The clamp hooks the front lip at the ammeter end of the motor bench.
export const recordDeskClamp=[shed.bench[2]/2-.182,.947,shed.bench[1]-shed.z-shed.bench[3]/2] as const
export const recordDeskSource=[1.31,1.742,.955] as const
export const recordDeskAim=[1.747,1.122,.563] as const
const axis=new Vector3(...recordDeskAim).sub(new Vector3(...recordDeskSource)).normalize()

// One bounded spotlight evaluated on existing meshes, not a renderer light.
export const recordDeskLightGLSL=`
  float recordDeskFalloff(vec3 q){
    vec3 ray=q-${lightVector(recordDeskSource)};
    float d=length(ray);
    float beam=smoothstep(.90,.976,dot(ray,${lightVector(axis.toArray())})/max(d,.001));
    return beam*(1.-smoothstep(.88,1.22,d))*smoothstep(.68,.862,q.y)*
      (1.-smoothstep(2.06,2.185,q.x));
  }`

export function addRecordDeskLamp(frame:Batch,diffuser:Batch){
  const [x,y,z]=recordDeskClamp
  const olive=0x5c6251, paint=0x797e67, oxide=0x97795c, rim=0x4e5143
  // C-clamp embraces the tabletop and steel fascia; the screw bears against the apron.
  frame.box(x,y-.104,z-.028,.094,.222,.036,iron)
  frame.box(x,y+.008,z+.030,.092,.019,.119,olive)
  frame.box(x,y-.214,z+.024,.092,.024,.125,olive)
  drum(frame,1,x,y-.220,z+.051,.0115,.086,steel)
  drum(frame,1,x,y-.197,z+.051,.024,.009,steel,dark)
  frame.beam([x-.043,y-.255,z+.051],[x+.043,y-.255,z+.051],.007,oxide)
  for(const s of [-1,1])frame.box(x+s*.045,y-.255,z+.051,.013,.018,.018,iron)
  drum(frame,1,x,y+.035,z-.009,.037,.040,olive,steel)
  // Two articulated arms, with paired tension springs and friction pivots.
  const a:XYZ=[x,y+.064,z-.007], b:XYZ=[1.52,1.463,1.145], c:XYZ=[1.190,1.846,1.112]
  for(const s of [-1,1]){
    const offset=(p:XYZ,d:number):XYZ=>[p[0],p[1]+d,p[2]+s*.023]
    frame.beam(offset(a,.003),offset(b,-.009),.012,olive)
    frame.beam(offset(b,.014),offset(c,.005),.010,paint)
    const start=offset([1.574,1.11,1.197],0), end=offset([1.526,1.385,1.157],0)
    frame.beam(start,end,.008,steel)
    // The tight spring coils are approximated as a short zigzag, visible without thickening the arm.
    const coil:XYZ[]=Array.from({length:16},(_,i)=>{
      const t=i/15
      return [start[0]+(end[0]-start[0])*t+(i%2?.009:-.009),start[1]+(end[1]-start[1])*t,start[2]+(end[2]-start[2])*t]
    })
    wire(frame,coil,.003,iron)
  }
  for(const [u,h,v] of [a,b,c])drum(frame,2,u,h,v,.026,.072,rim,steel)
  // Pressed shade around the actual direction of the bulb, opening on the record side.
  const right=new Vector3(0,1,0).cross(axis).normalize()
  const up=axis.clone().cross(right)
  const n=14
  const ring=(i:number,r:number,d:number):XYZ=>{
    const angle=i*Math.PI*2/n
    return new Vector3(...recordDeskSource).addScaledVector(axis,d)
      .addScaledVector(right,Math.cos(angle)*r).addScaledVector(up,Math.sin(angle)*r).toArray()
  }
  // A forked carrier lets the lamp housing tilt on a transverse axle.
  const back=ring(0,0,-.152), pivot=ring(0,0,-.161)
  const fork=(s:number,span:number):XYZ=>new Vector3(...pivot).addScaledVector(right,s*span).toArray()
  frame.beam(c,pivot,.014,olive)
  for(const s of [-1,1]){
    const cheek=fork(s,.037), tip=fork(s,.051)
    frame.beam(c,cheek,.013,rim)
    frame.beam(cheek,tip,.010,olive)
    frame.box(...tip,.017,.017,.017,steel)
  }
  frame.beam(fork(-1,.050),fork(1,.050),.007,oxide)
  // Heat-resistant flex loops around the friction joint and enters the rear collar.
  wire(frame,[[b[0]+.025,b[1]+.016,b[2]+.021],[1.39,1.64,1.147],
    [c[0]+.029,c[1]-.035,c[2]+.028],[c[0]+.014,c[1]+.049,c[2]+.019],fork(1,.024),back],.004,dark)
  for(let i=0;i<n;i++){
    const j=i+1
    frame.quad(ring(i,.045,-.139),ring(j,.045,-.139),ring(j,.076,-.086),ring(i,.076,-.086),i%4 ? olive : paint)
    // The folded back plate fully closes the shade around the swivel boss.
    frame.quad(ring(j,.045,-.139),ring(i,.045,-.139),ring(i,.024,-.152),ring(j,.024,-.152),0x6d715e)
    frame.quad(ring(j,.024,-.152),ring(i,.024,-.152),ring(i,.022,-.174),ring(j,.022,-.174),olive)
    frame.quad(ring(j,.022,-.174),ring(i,.022,-.174),ring(i,0,-.174),ring(j,0,-.174),rim)
    frame.quad(ring(i,.076,-.086),ring(j,.076,-.086),ring(j,.123,0),ring(i,.123,0),i%5 ? paint : 0x888a70)
    frame.quad(ring(i,.123,0),ring(j,.123,0),ring(j,.119,.011),ring(i,.119,.011),oxide)
    frame.quad(ring(i,.119,.011),ring(j,.119,.011),ring(j,.105,-.023),ring(i,.105,-.023),0xbca77d)
    diffuser.quad(ring(i,.105,-.023),ring(j,.105,-.023),ring(j,.004,-.043),ring(i,.004,-.043),i%3 ? 0xffc682 : 0xffd697)
  }
  wire(frame,[[a[0]+.02,a[1]+.015,a[2]-.04],[x+.034,.968,z-.03],[x+.116,.953,z+.093],
    [1.745,.954,1.692],[1.75,1.01,1.852],[1.779,1.066,1.946]],.006,dark)
}
