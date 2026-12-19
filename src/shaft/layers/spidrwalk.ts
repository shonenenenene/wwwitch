import type { Group, Material } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { shade, tau } from '../forms.ts'
import { panels } from './spidrwalkAtlas.ts'

const {sin,cos,abs,PI}=Math
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
type Surface=(u:number,v:number)=>XYZ
type Dye=number|((u:number,v:number)=>number)
type Panel=keyof typeof panels

// Local dimensions in mm, measured from the back of the heel. Positive
// x is the little-toe side on either foot. Mirror the last but not the print.
const last=[
  // z, half width, offset, instep, outsole lip, arch rise
  [0,1,0,66,33,7],[5,18,0,77,27,3],[16,34,0,83,21,0],
  [36,42,0,89,17,0],[61,44,0,91,15,0],[85,43,2,94,15,3],
  [108,43,4,102,21,6],[123,44,5,104,28,6],[139,46,5,87,27,3],
  [156,49,4,71,24,1],[176,53,2,58,16,0],[196,57,1,50,13,0],
  [212,58,0,45,14,0],[227,58,0,42,14,1],[240,56,-1,37,14,2],
]
function station(z:number){
  const n=last.findIndex(p=>p[0]>=z)
  const i=n<0?last.length-1:Math.max(n,1),a=last[i-1],b=last[i]
  const t=(z-a[0])/(b[0]-a[0])
  return {w:mix(a[1],b[1],t),x:mix(a[2],b[2],t),h:mix(a[3],b[3],t),
    lip:mix(a[4],b[4],t),rise:mix(a[5],b[5],t)}
}
// Centre, radius, length to the tip, height, splay. The toe clefts
// follow the diagonal line of the toe joints across the ball of the foot.
const toes=[
  [-42,16.9,297,37,-1.7],[-12.6,11.8,295,33,-.1],[11,10.7,286,31,1.3],
  [32.5,9.7,271,29,2.1],[51,8.4,253,27,2.5],
]
const joint=(x:number)=>239-27*Math.max(0,x/56)**1.4
const sole=0x434448,edge=0x65666b,mesh=0x515157,film=0x5d5e60,black=0x222326

export function spidrwalkPair(root:Group,material:Material){
  const m=new Batch()
  for(const s of [-1,1]){
    const x=s*.197,z=.466+s*.028
    m.rotatedY(x,z,s*.24,()=>shoe(m,s,([u,h,d])=>[x+s*.00109*u,.001*(h+1.6),z+.001*(d-62)]))
  }
  m.attach(root,material)
  root.children[root.children.length-1].name='Spidrwalk • Total Black'
}

function shoe(m:Batch,sign:number,world:(p:XYZ)=>XYZ){
  // UV islands share one opaque material. V progresses from heel to toe.
  function grid(panel:Panel,n:number,k:number,at:Surface,tint:Dye,rect=[0,0,1,1]){
    const [u0,v0,u1,v1]=rect
    const row=(j:number)=>Array.from({length:n+1},(_,i):[XYZ,number,number]=>
      [world(at(i/n,j/k)),mix(u0,u1,i/n),mix(v0,v1,j/k)])
    let prev=row(0)
    for(let j=1;j<=k;j++){
      const next=row(j)
      for(let i=0;i<n;i++)m.patchPolygon([prev[i],prev[i+1],next[i+1],next[i]],panels[panel],
        typeof tint==='number'?tint:tint((i+.5)/n,(j-.5)/k))
      prev=next
    }
  }
  const upper=(t:number,z:number,lift=0):XYZ=>{
    const a=PI*.5*t,{w,x,h,lip}=station(z)
    const rise=Math.max(0,cos(a))**.81
    return [x+sin(a)*(w+lift),lip+rise*(h-lip+lift),z]
  }
  const span=(t:number,j:number)=>{
    const z=last[j][0]
    return z-Math.max(0,(z-196)/44)*(240-joint(56*sin(t*PI*.5)))
  }
  const count=last.length-1
  const sideShade=(u:number)=>.61+.44*sin(PI*u)+.07*cos(PI*u)
  for(const [a,b] of [[0,7],[7,10],[10,12],[12,14]]){
    const panel=a===10?'film':'knit'
    for(const start of [-1,0]){
      grid(panel,10,b-a,(u,v)=>upper(start+u,span(start+u,Math.round(mix(a,b,v)))),
        (u,v)=>shade(panel==='film'?film:mesh,sideShade((start+1+u)*.5)*(a===0?.73+.24*v:1)),
        [0,0,1,a===0?1:a===7?.86:.54])
    }
  }
  // Wrap the outsole up the sides and underneath the toes.
  function outsole(path:(v:number,s:number)=>[number,number,number,number,number],steps:number,toe=false){
    const rim=[[1,1],[1.02,.92],[1.015,.44],[.98,.16],[.88,0]]
    for(const s of [-1,1]){
      grid('rubber',4,steps,(u,v)=>{
        const [x,w,z,lip,rise]=path(v,s),[scale,f]=rim[Math.round(u*4)]
        return [x+s*w*scale,mix(rise,lip,f),z]
      },(u,v)=>toe && v>.69 ? [0x434448,0x404247,sole,black][Math.floor(u*4)] :
        [edge,sole,0x242529,black][Math.floor(u*4)])
    }
    grid('tread',1,steps,(u,v)=>{
      const [x,w,z,,rise]=path(v,u*2-1)
      return [x+.88*w*(u*2-1),rise,z]
    },0x454549)
  }
  outsole((v,s)=>{
    const i=Math.round(v*count),z=span(s,i),{x,w,lip,rise}=station(z)
    return [x,w,z,lip,rise]
  },count)
  // Toe pockets each have a curved knitted vamp, moulded cap, textile
  // sidewalls and a continuous tread that turns up over the end.
  for(const [index,[x,r,tip,h,splay]] of toes.entries()){
    const start=joint(x)-16
    const sections=[
      [start,1.15,h-6,11,3],[start+13,1.09,h+2,12,2],[start+24,.98,h,12,1],
      [tip-24,.94,h-2,12,0],[tip-13,.94,h-3,14,1],[tip-7,.88,h-4,h-11,3],
      [tip-2,.69,h-6,h-7,6],[tip,.38,h-8,h-8,8],
    ]
    const part=(n:number)=>{const [z,w,top,lip,rise]=sections[n]
      return {cx:x+splay*n/7,w:r*w,z,top,lip,rise}}
    // The knitted gusset blends the sloping last into each pocket.
    // Its back edge shares the vertices of the instep. Its front edge
    // follows the rim of the individual toe, including both toe clefts.
    const joins=[-1,-.3,0,.2,.4,1],lo=joins[index],hi=joins[index+1]
    const join=(u:number,v:number):XYZ=>{
      const t=mix(lo,hi,u),p=upper(t,span(t,count))
      const {cx,w,z,top,lip}=part(2),angle=PI*(u-.5)
      const height=lip+(top-lip)*Math.max(0,cos(angle))**.64
      return [mix(p[0],cx+w*sin(angle),v),mix(p[1],height,v)+1.4*sin(v*PI),mix(p[2],z,v)]
    }
    grid('knit',10,3,join,(u,v)=>shade(mesh,sideShade(u)*(1-.18*v)),[0,0,.41,.19])
    for(const [a,b] of [[0,3],[3,5],[5,7]]){
      grid(a===0?'knit':a===3?'film':'rubber',10,b-a,(u,v)=>{
        const {cx,w,z,top,lip}=part(Math.round(mix(a,b,v)))
        const t=(2*u-1)*PI*.5
        return [cx+w*sin(t),lip+(top-lip)*Math.max(0,cos(t))**.64,z]
      },u=>shade(abs(u-.5)>.36&&a!==5?black:a===3?film:mesh,sideShade(u)),[0,0,.38,.53])
    }
    outsole(v=>{
      const {cx,w,z,lip,rise}=part(Math.round(v*7))
      return [cx,w,z,lip,rise]
    },7,true)
    grid('rubber',6,4,(u,v)=>{
      const a=PI*(u-.5)
      return [x+splay+r*.38*sin(a),mix(8,h-8,v),tip+cos(a)*2.1*sin(v*PI)]
    },(u,v)=>shade(sole,.84+v*.31+.14*cos(PI*(u-.29))))
  }

  // Saddle reinforcements, the heel counter, and three woven keepers on each side.
  for(const s of [-1,1]){
    grid('film',6,11,(u,v)=>upper(s*mix(.4+.47*(1-v)**3,1,u),mix(92,202,v),1.2),
      (u,v)=>shade(film,1.05-.36*u+.1*sin(v*PI*3)),[0,0,.76,1])
    grid('rubber',5,9,(u,v)=>upper(s*mix(.38+.17*v,1,u),mix(2,62+23*sin(PI*u),v),1.6),
      (u,v)=>shade(0x454442,.65+.16*sin(PI*v)+.19*cos(2*u)))
    for(const [d,top,end,base,width] of [[147,.98,156,.46,13],[187,.99,198,.31,12]]){
      grid('strap',2,9,(u,v)=>upper(s*mix(top,base,v),mix(d,end,v)+(u-.5)*width,3.4),
        (u)=>u<.5?0x373738:0x484846)
    }
    grid('strap',12,1,(u,v)=>upper(s*(.48-.1*u+.12*v),mix(38,126,u),3.7),0x474648)
    lace([8,16,36,61,85,108,123,128].map(d=>upper(s*.34,d,2.2)),2.8,0x353639)
  }
  // Rimmed heel loop and black elastic speed lace. A few sides per
  // cross-section keep the cord round at the game's pixel scale.
  function lace(points:XYZ[],radius:number,tint:number){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],angle=Math.atan2(b[2]-a[2],b[0]-a[0])
      grid('rubber',6,1,(u,v)=>{
        const p=v?b:a,k=cos(u*tau)*radius
        return [p[0]-k*sin(angle),p[1]+radius*sin(u*tau),p[2]+k*cos(angle)]
      },u=>shade(tint,1+.48*sin(u*tau)))
    }
  }
  for(const s of [-1,1]){
    const route=[[0,210],[s*.31,198],[s*.34,188],[s*.19,181],[0,176],
      [-s*.26,166],[-s*.46,156],[-s*.46,139],[-s*.38,126],[-s*.19,133],[0,141]]
    const path:XYZ[]=[]
    for(let i=1;i<route.length;i++){
      const [a,z]=route[i-1],[b,d]=route[i]
      for(let j=0;j<3;j++)
        path.push(upper(mix(a,b,j/3),mix(z,d,j/3),4.3+(s>0?1:0)))
    }
    path.push(upper(0,141,5))
    lace(path,1.65,0x414244)
    lace([[s*.055,145],[s*.095,166],[s*.126,189],[s*.16,212],[s*.153,220],[s*.119,223],[0,224]]
      .map(([a,d])=>upper(a,d,d>211?4.8:7)),1.85,0x434345)
  }
  // Faceted toggle, tapered towards the tip of the foot.
  const toggle=[[136,0,0],[137,5,4],[140,8,7],[143,8,10],[156,7,10],[160,5,8],[161,0,0]]
  grid('rubber',10,6,(u,v)=>{
    const [z,w,h]=toggle[Math.round(v*6)],p=upper(0,z,8)
    return [p[0]+sin(u*tau)*w,p[1]+h*cos(u*tau),z]
  },(u,v)=>shade(0x3e3d3f,.86+.48*cos(tau*u)+(v<.35?.32:0)))
  grid('strap',4,1,(u,v)=>[mix(-6,6,u),mix(50,93,v),-2+3*sin(u*PI)],0x333333)
  grid('strap',2,1,(u,v)=>[mix(-18,18,u),mix(53,66,v),-3+9*abs(2*u-1)],black)

  // Keep the lettering readable on both the curved forefoot and lateral sole.
  grid('name',10,3,(u,v)=>upper(-.283+sign*(u-.5)*.52,221+15*v,4.2),0xffffff)
  grid('name',8,1,(u,v)=>{
    const z=134-sign*(u-.5)*31,{x,w}=station(z)
    return [x+w*1.025+1.6,26.5-10.3*v,z]
  },0xffffff)
  // Alternating moulded teeth around the outer lip.
  for(const s of [-1,1])for(let i=0;i<18;i++){
    const z=15+i*11
    if(s===1 && abs(z-134)<19)continue
    grid('rubber',2,1,(u,v)=>{
      const d=z+(2*u-1)*(v?2:5),{x,w,rise}=station(d)
      return [x+s*w*(u===.5?1.045:1.016),rise+2+7*v,d]
    },u=>u<.5?0x242529:0x49494b)
  }
}
