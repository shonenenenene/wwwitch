import { garageLitterFinish } from './garageLightField.ts'
import { garageScraps,garageScrapAt,garageScrapSurface } from './garageLitter.ts'
import { debrisCount,yardDebris } from './yardDebris.ts'
import { yardToolAir } from './yardToolAir.ts'
import { BufferGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, Group, Mesh, Sphere, Vector3, type Material } from 'three'
import { Batch, type XYZ } from '../batch.ts'
import { yardBroomRuntime } from './yardBroomRuntime.ts'
import { drum } from './machinery.ts'
import { pivotPoint, repairShedSite, shedFront, yardProps } from '../repairYard.ts'
import { deckHeight, starterHeight } from '../starter.ts'
import { breeze } from '../yardLife.ts'

export const falloutPeriod=33
// Редкие серии, а не снег: целлофан ловит воздух, бумага падает быстрее.
export const fallout=[
  {x:23.53,z:-6.82,dx:-1.72,dz:.68,delay:1.05,fall:3.3,coast:7.6,size:.33,color:0xb8a78d},
  {x:29.91,z:-5.68,dx:1.52,dz:-.51,delay:4.7,fall:4.1,coast:6.4,size:.39,color:0x777450},
  {x:24.11,z:-9.91,dx:.95,dz:-1.43,delay:8.4,fall:3.6,coast:5.8,size:.24,color:0x9a7766},
  {x:31.16,z:-7.68,dx:-.84,dz:1.04,delay:12.3,fall:4.7,coast:6.7,size:.25,color:0xa69b85},
  {x:30.17,z:7.02,dx:-1.19,dz:-.81,delay:1.9,fall:3.85,coast:5.7,size:.32,color:0x9d8e64},
  {x:20.33,z:6.48,dx:1.24,dz:.59,delay:6.65,fall:4.22,coast:5.8,size:.34,color:0xb6b0a1},
  {x:34.37,z:1.87,dx:-.85,dz:1.36,delay:10.15,fall:3.74,coast:6.15,size:.31,color:0x768695},
  {x:27.43,z:-8.34,dx:-1.49,dz:1.07,delay:15.8,fall:4.3,coast:5.95,size:.36,color:0x9f907e},
  {x:22.04,z:-6.61,dx:1.36,dz:.77,delay:19.1,fall:4.05,coast:6.2,size:.30,color:0x8e8366},
  {x:23.65,z:7.63,dx:1.25,dz:-.73,delay:22.5,fall:3.86,coast:5.51,size:.33,color:0xb1a18a},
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

export const garageLitterStart=fallout.length+scraps.length
const ribbonsStart=garageLitterStart+garageScraps.length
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
function groundedLitter(m:Batch,which:number) {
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
  if(which===3){can(0,0,0,0x885742);return}
  if(which===0){can(21.49,-4.48,-.83,0x765043);return}
  if(which===1){can(31.99,4.27,.37,0x626e64);return}
  m.box(31.73,.014,4.46,.11,.027,.071,0x3c3b32)
  m.box(31.731,.029,4.463,.098,.007,.047,0x7d7765)
  for(const x of [31.705,31.755])drum(m,1,x,.035,4.466,.013,.008,0x43483f,0x89857a)
}

export function yardLitter(material:Material,homeLight?:{value:number}) {
  const litterFinish=homeLight?garageLitterFinish(material,homeLight):material
  // Две стороны, складки и цветные края в одном меше на существующем материале.
  const slots=ribbonsStart+ribbons.length, rows=8, cols=4
  const stride=(rows+1)*cols
  const pos=new Float32BufferAttribute(new Float32Array(slots*stride*3),3).setUsage(DynamicDrawUsage)
  const colors=[], indices=[], uv=[]
  const color=new Color()
  for(let n=0;n<slots;n++){
    const c=n<fallout.length ? fallout[n].color :
      n<garageLitterStart ? scraps[n-fallout.length][4] : n<ribbonsStart ? garageScraps[n-garageLitterStart].color : ribbons[n-ribbonsStart].color
    color.setHex(c)
    for(let i=0;i<=rows;i++) for(let j=0;j<cols;j++){
      const label=j===2 && i>=2 && i<=4 && n%3===0 && n<ribbonsStart
      const garageFoil=n>=garageLitterStart && n<ribbonsStart && (i===1 || i===7 || (j===2 && i===4))
      const shade=garageFoil ? 1.62 : label ? 1.77 : j===0 || j===3 ? .83 : (.88+.29*Math.sin(n+i*.9+j))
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
  geo.boundingSphere=new Sphere(new Vector3(25,11,-1.2),22)
  const mesh=new Mesh(geo,litterFinish)
  mesh.name='CourtyardWindLitter'
  const looseProps=[[21.49,-4.48],[31.99,4.27],[31.73,4.46]].map(([x,z],i)=>{
    const holder=new Group(), batch=new Batch()
    groundedLitter(batch,i); batch.attach(holder,litterFinish)
    for(const obj of holder.children)if(obj instanceof Mesh)obj.geometry.translate(-x,0,-z)
    holder.name='SweepableSalvage'+i; holder.position.set(x,0,z);mesh.add(holder)
    return {holder,x,z}
  })
  const base=ribbonsStart+looseProps.length
  const rig=yardBroomRuntime(material,base+debrisCount)
  mesh.add(rig.brush,rig.spare,rig.hand)
  const debris=yardDebris(mesh,litterFinish,rig,base,m=>groundedLitter(m,3)),toolAir=yardToolAir(mesh)
  const center:XYZ=[0,0,0]
  const collapsed=new Uint8Array(slots)
  function parcel(n:number,x:number,y:number,z:number,size:number,yaw:number,flip:number,air:number,time:number,falling=false) {
    if(size<.0005){
      if(!collapsed[n])for(let i=n*stride;i<(n+1)*stride;i++)pos.setXYZ(i,x,-3,z)
      collapsed[n]=1;return
    }
    collapsed[n]=0
    const co=Math.cos(yaw),si=Math.sin(yaw), k=Math.cos(flip), v=Math.sin(flip)
    const garageFold=n>=garageLitterStart && n<ribbonsStart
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
        if(!falling) clearance=Math.min(clearance,py-starterHeight(px,pz)+deckHeight-(garageFold?garageScrapSurface(px,pz):0))
      }
    }
    if(!falling) {
      const idle=n<fallout.length ? .045 : .022
      const lift=Math.max(0,y-starterHeight(x,z)+deckHeight-idle-(garageFold?garageScrapSurface(x,z):0))
      const settle=Math.max(.004-clearance,(1-air)*(.004+lift-clearance))
      for(let i=n*stride;i<(n+1)*stride;i++)pos.setY(i,pos.getY(i)+settle)
    }
  }
  let quietVersion=-1,previousCycle=-1
  function update(time:number,still:boolean) {
    const quietCycle=Math.floor(rig.time()/falloutPeriod)
    debris(still)
    if(still && quietVersion===rig.version() && previousCycle===quietCycle)return
    quietVersion=still?rig.version():-1;previousCycle=quietCycle
    const t=still ? 0 : time
    for(let n=0;n<fallout.length;n++){
      const d=fallout[n]
      const cycle=Math.floor((t-d.delay)/falloutPeriod)
      const local=t-d.delay-cycle*falloutPeriod
      if(rig.placed(n)){
        const k=rig.slot(n,cycle,d.x,d.z,true,still)
        parcel(n,d.x+k.x,k.lift+.045,d.z+k.z,d.size,n*1.9+k.turn,k.flip,k.falling?1:0,t,k.falling)
        continue
      }
      if(still){
        // No animated fall or flutter, but a fresh floor batch remains available between showers.
        if(n%2!==0){parcel(n,d.x,-3,d.z,0,0,0,0,0);continue}
        const x=d.x+d.dx,z=d.z+d.dz,k=rig.slot(n,quietCycle,x,z,true,true)
        parcel(n,x,starterHeight(x,z)-deckHeight+.045,z,d.size*k.amount,n*1.9,0,0,0);continue
      }
      if(cycle<0){parcel(n,d.x,-3,d.z,0,0,0,0,0);continue}
      const landed=local>=d.fall
      const moving=falloutAt(n,t,center)
      if(!moving){
        center[0]=d.x+d.dx;center[2]=d.z+d.dz
        center[1]=starterHeight(center[0],center[2])-deckHeight+.045
      }
      const air=1-smooth(cap((local-d.fall+.39)/.77))
      // Each slot stays on the deck until swept, or quietly blows away just before the next shower.
      const recycle=1-smooth(cap((local-falloutPeriod+.95)/.95))
      const k=rig.slot(n,cycle,center[0],center[2],landed,still)
      const yaw=n*1.9+Math.sin(Math.min(local,d.fall+d.coast)*2.3)*(.25+.74*air)
      parcel(n,center[0]+k.x,center[1]+k.lift,center[2]+k.z,d.size*recycle*k.amount,yaw,
        (.13+.88*air)*Math.sin(Math.min(local,d.fall+d.coast)*5.9+n),air,t)
    }
    for(let k=0;k<scraps.length;k++){
      const [x,z,size,yaw]=scraps[k]
      const wind=still ? 0 : breeze(t), d=wind*(.19+.19*Math.sin(t*.72+k*2.1))
      const id=k+fallout.length,fx=x+d,fz=z-d*.32,move=rig.slot(id,-1,fx,fz,true,still)
      parcel(id,fx+move.x,.022+wind*.023+move.lift,fz+move.z,size*move.amount,yaw+d*.92+move.turn,wind*.16+move.flip,0,t+k,move.falling)
    }
    for(let k=0;k<garageScraps.length;k++){
      const d=garageScraps[k],id=garageLitterStart+k
      const [x,z,gust]=garageScrapAt(d,t,still)
      const m=rig.slot(id,-1,x,z,true,still,false,d.size*.49), air=rig.placed(id)?0:gust
      const ripple=air*(.034+.093*Math.abs(Math.sin(t*21+k)))
      parcel(id,x+m.x,.022+m.lift+ripple+garageScrapSurface(x+m.x,z+m.z),z+m.z,d.size*m.amount,d.yaw+m.turn+air*.52*Math.sin(t*3.1),m.flip+air*.64*Math.sin(t*8+k),air,t+k,m.falling)
    }
    for(let k=0;k<ribbons.length;k++){
      const slot=k+ribbonsStart,{width,yaw}=ribbons[k]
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
    for(let i=0;i<looseProps.length;i++){
      const {holder,x,z}=looseProps[i],m=rig.slot(ribbonsStart+i,-1,x,z,true,still,true)
      holder.visible=m.amount>.001
      holder.position.set(x+m.x,m.lift,z+m.z); holder.scale.setScalar(m.amount);holder.rotation.set(m.flip,m.turn,0)
    }
    pos.needsUpdate=true
  }
  update(0,false)
  return {mesh,update,takeSweepSound:rig.takeSound,
    broomFrame(...args:Parameters<typeof rig.frame>){
      rig.frame(...args)
      toolAir.update(rig.time(),rig.effectJet(),rig.effectFloor(),rig.effectDrift(),args[4])
    },broomHands:rig.hand,blower:rig.spare,blowerJet:toolAir.jet}
}
