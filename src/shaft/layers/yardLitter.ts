import { BufferGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, Mesh, Sphere, Vector3, type Material } from 'three'
import type { Batch, XYZ } from '../batch.ts'
import { drum } from './machinery.ts'
import { pivotPoint, repairShedSite, shedFront, yardProps } from '../repairYard.ts'
import { deckHeight, starterHeight } from '../starter.ts'
import { breeze } from '../yardLife.ts'

export const falloutPeriod=37
// Редкие серии, а не снег: целлофан ловит воздух, бумага падает быстрее.
export const fallout=[
  {x:23.53,z:-6.82,dx:-1.72,dz:.68,delay:1.05,fall:3.3,coast:7.6,size:.33,color:0xb8a78d},
  {x:29.91,z:-5.68,dx:1.52,dz:-.51,delay:4.7,fall:4.1,coast:6.4,size:.39,color:0x777450},
  {x:24.11,z:-9.91,dx:.95,dz:-1.43,delay:8.4,fall:3.6,coast:5.8,size:.24,color:0x9a7766},
  {x:31.16,z:-7.68,dx:-.84,dz:1.04,delay:12.3,fall:4.7,coast:6.7,size:.25,color:0xa69b85},
] as const

const [mastX,mastZ]=pivotPoint(repairShedSite,repairShedSite.x+1.93,shedFront+.12)
const [boardX,boardZ,boardW,boardD]=yardProps.board
type Ribbon={anchor:XYZ, length:number, width:number, color:number, yaw:number}
export const ribbons:readonly Ribbon[]=[
  {anchor:[mastX,3.54,mastZ],length:.49,width:.052,color:0x9c7951,yaw:.59},
  {anchor:[boardX+boardW*.5+.020,1.87,boardZ+boardD*.5-.058],length:.38,width:.037,color:0x978e70,yaw:.14},
  {anchor:[28.4,.98,-11.6],length:.52,width:.059,color:0x874936,yaw:1.18},
]

const scraps=[
  [21.64,-3.96,.29,.45,0x776b4d],
  [22.11,-4.18,.19,-.32,0xc0ad8e],
  [31.76,-1.96,.32,1.3,0x75796a],
  [31.99,-2.14,.19,-.7,0x9a7660],
  [32.13,4.14,.23,.27,0x9f9b87],
  [33.44,4.77,.27,-.8,0x7f6247],
  [27.43,-10.03,.22,.47,0x909481],
] as const

const smooth=(t:number)=>t*t*(3-2*t)
const cap=(t:number)=>Math.max(0,Math.min(1,t))

export function falloutAt(i:number,time:number,out:XYZ) {
  const d=fallout[i]
  const local=((time%falloutPeriod)+falloutPeriod)%falloutPeriod-d.delay
  if(local<0 || local>d.fall+d.coast) return false
  const p=cap(local/d.fall), g=Math.max(0,local-d.fall), k=g/d.coast
  const travel=.29*p+.71*smooth(k)
  // Лишь при сильном порыве обёртка подпрыгивает; остальное время скользит.
  const wind=breeze(time), lift=Math.max(0,Math.sin(g*5.1))*wind*.17*(1-k)
  const sway=Math.sin(local*4+i)*.12*Math.sin(Math.PI*p)
  out[0]=d.x+d.dx*travel+sway
  out[2]=d.z+d.dz*travel-sway*.42
  out[1]=starterHeight(out[0],out[2])-deckHeight+.045+
    (local<d.fall ? (1-p)*(9.5+1.45*i)-Math.sin(p*Math.PI)*.34 : lift)
  return true
}

export function ribbonAt(i:number,p:number,time:number,out:XYZ,still=false) {
  const {anchor:[x,y,z],length,yaw}=ribbons[i]
  const power=still ? 0 : breeze(time)
  const wave=Math.sin(time*5.7-p*12+i*2.7)*power, ripple=Math.sin(time*8.6-p*16)*power
  const extension=length*p*(.21+power*.66)
  out[0]=x+Math.cos(yaw)*extension+wave*p*p*.05
  out[1]=y-length*p*Math.sqrt(1-(.21+power*.66)**2)+ripple*p*p*.068
  out[2]=z+Math.sin(yaw)*extension+ripple*p*p*.054
  return out
}

// Смятые банки и сломанная кассета: то, что ветер уже пригнал к стенам.
export function groundedLitter(m:Batch) {
  function can(x:number,z:number,angle:number,tint:number){
    const c=Math.cos(angle),s=Math.sin(angle)
    const ring=(i:number,side:number,r:number):XYZ=>{
      const a=i/12*Math.PI*2
      const u=side*.067+.009*Math.sin(a*2+side)
      const v=Math.cos(a)*r*(.8+.2*Math.abs(Math.sin(a+side)))
      return [x+c*u-s*v,.027+Math.sin(a)*r*.69,z+s*u+c*v]
    }
    const middle=(i:number):XYZ=>{
      const a=ring(i,-1,.035),b=ring(i,1,.031),pinch=i%12%5===1 ? .61 : 1
      return [x+(a[0]+b[0]-2*x)*pinch*.5,.027+((a[1]+b[1])*.5-.027)*pinch,z+(a[2]+b[2]-2*z)*pinch*.5]
    }
    for(let i=0;i<12;i++){
      const left=ring(i,-1,.035),next=ring(i+1,-1,.035)
      const right=ring(i,1,.031),edge=ring(i+1,1,.031)
      const fold=middle(i),fnext=middle(i+1)
      m.quad(left,fold,fnext,next,i%4===0 ? 0x998e73 : tint)
      m.quad(fold,right,edge,fnext,i%3 ? tint : 0xaaa18d)
      for(const side of [-1,1]){
        const a=ring(i,side,side<0 ? .035 : .031),b=ring(i+1,side,side<0 ? .035 : .031)
        m.beam(a,b,.0025,0xa59c82)
        const center:XYZ=[x+c*side*.067,.027,z+s*side*.067]
        m.planarTriangle(side<0 ? a : b,side<0 ? b : a,center,0x77766b,1)
      }
    }
  }
  can(21.49,-4.48,-.83,0x765043)
  can(31.99,4.27,.37,0x626e64)
  m.box(31.73,.014,4.46,.11,.027,.071,0x3c3b32)
  m.box(31.731,.029,4.463,.098,.007,.047,0x7d7765)
  for(const x of [31.705,31.755])drum(m,1,x,.035,4.466,.013,.008,0x43483f,0x89857a)
}

export function yardLitter(material:Material) {
  // Две стороны, складки и цветные края в одном меше на существующем материале.
  const slots=fallout.length+scraps.length+ribbons.length, rows=8, cols=4
  const stride=(rows+1)*cols
  const pos=new Float32BufferAttribute(new Float32Array(slots*stride*3),3).setUsage(DynamicDrawUsage)
  const colors=[], indices=[], uv=[]
  const color=new Color()
  for(let n=0;n<slots;n++){
    const c=n<fallout.length ? fallout[n].color :
      n<fallout.length+scraps.length ? scraps[n-fallout.length][4] : ribbons[n-fallout.length-scraps.length].color
    color.setHex(c)
    for(let i=0;i<=rows;i++) for(let j=0;j<cols;j++){
      const label=j===2 && i>=2 && i<=4 && n%3===0 && n<fallout.length+scraps.length
      const shade=label ? 1.77 : j===0 || j===3 ? .83 : (.88+.29*Math.sin(n+i*.9+j))
      colors.push(color.r*shade,color.g*shade,color.b*shade)
      uv.push(j/(cols-1),i/rows)
      if(i===rows || j===cols-1) continue
      const a=n*stride+i*cols+j,b=a+1,c=a+cols,d=c+1
      indices.push(a,b,d,a,d,c,a,d,b,a,c,d)
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',pos)
  geo.setAttribute('color',new Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.boundingSphere=new Sphere(new Vector3(25,6,-3.2),16)
  const mesh=new Mesh(geo,material)
  mesh.name='CourtyardWindLitter'
  const center:XYZ=[0,0,0]
  let wasStill=false
  function parcel(n:number,x:number,y:number,z:number,size:number,yaw:number,flip:number,air:number,time:number) {
    const co=Math.cos(yaw),si=Math.sin(yaw), k=Math.cos(flip), v=Math.sin(flip)
    let clearance=Infinity
    for(let i=0;i<=rows;i++){
      const p=i/rows, along=(p-.5)*size
      const silhouette=(.73+.27*Math.sin(Math.PI*p))*(.91+.09*Math.sin(n*2+i*2.3))
      for(let j=0;j<cols;j++){
        const s=j/(cols-1)-.5
        const local=along+size*.037*Math.sin(j*1.7+n+i)
        const across=s*size*.73*silhouette
        const fold= (.027*Math.sin(i*1.15+j*2+n)+.031*Math.abs(s))*size +
          Math.sin(i*1.48-j*2.1-time*8+n)*air*.105*size
        const width=across*k-fold*v
        const px=x+co*local-si*width, py=y+across*v+fold*k, pz=z+si*local+co*width
        pos.setXYZ(n*stride+i*cols+j,px,py,pz)
        // Кромка касается реальной проступи, а не зависает над ней.
        if(size) clearance=Math.min(clearance,py-starterHeight(px,pz)+deckHeight)
      }
    }
    if(size) {
      const idle=n<fallout.length ? .045 : .022
      const lift=Math.max(0,y-starterHeight(x,z)+deckHeight-idle)
      const settle=Math.max(.004-clearance,(1-air)*(.004+lift-clearance))
      for(let i=n*stride;i<(n+1)*stride;i++)pos.setY(i,pos.getY(i)+settle)
    }
  }
  function update(time:number,still:boolean) {
    if(still && wasStill)return
    wasStill=still
    const t=still ? 0 : time
    for(let n=0;n<fallout.length;n++){
      const d=fallout[n]
      if(still || !falloutAt(n,t,center)){
        parcel(n,d.x,-3,d.z,0,0,0,0,0)
        continue
      }
      const local=t%falloutPeriod-d.delay
      const air=1-smooth(cap((local-d.fall+.39)/.77))
      const gone=smooth(cap((local-d.fall-d.coast+1.3)/1.3))
      parcel(n,...center,d.size*(1-gone),n*1.9+Math.sin(local*2.3)*(.25+.74*air),
        (.13+.88*air)*Math.sin(local*5.9+n),air,t)
    }
    for(let k=0;k<scraps.length;k++){
      const [x,z,size,yaw]=scraps[k]
      const wind=still ? 0 : breeze(t), d=wind*(.19+.19*Math.sin(t*.72+k*2.1))
      parcel(k+fallout.length,x+d,.022+wind*.023,z-d*.32,size,yaw+d*.92,wind*.16,0,t+k)
    }
    for(let k=0;k<ribbons.length;k++){
      const slot=k+fallout.length+scraps.length,{width,yaw}=ribbons[k]
      for(let i=0;i<=rows;i++){
        const p=i/rows
        ribbonAt(k,p,t,center,still)
        for(let j=0;j<cols;j++){
          const s=(j/(cols-1)-.5)*width*(i===rows ? .67 : 1)
          const profile=p*p*s*Math.sin(t*5-i*1.6)*(still ? .15 : .82)
          pos.setXYZ(slot*stride+i*cols+j,center[0]+s*Math.sin(yaw),center[1]+profile,center[2]-s*Math.cos(yaw))
        }
      }
    }
    pos.needsUpdate=true
  }
  update(0,false)
  return {mesh,update}
}
