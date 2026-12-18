import { BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Mesh, type Material } from 'three'
import type { XYZ } from '../batch.ts'
import { cabin } from '../home.ts'
import { pivotPoint, repairShedSite as shed, yardTree, type Pivot } from '../repairYard.ts'
import { homeX, homeZ } from '../starter.ts'
import { frameHeight } from './treeWheels.ts'

// Ось прямо над угловой стойкой. Направляющая над внутренней щекой
// удерживает конец шнура внутри габаритов тележки даже вплотную к стене.
export const reelAxle:XYZ=[1.301,3.456,-.669]
export const treeInlet:XYZ=[reelAxle[0]-.138,reelAxle[1]+.302,reelAxle[2]+.17]

type Point=readonly [number,number]
// Учитываем свесы кровли и оставляем место для толщины кабеля и ветра.
const buildings=[
  {x:homeX,z:homeZ+(cabin.front+cabin.back)/2,yaw:0,
    w:cabin.half+.25,d:(cabin.back-cabin.front)/2+.31},
  {...shed,w:shed.width/2+.34,d:shed.depth/2+.50},
]
const corners=buildings.flatMap(b=>[-1,1].flatMap(i=>[-1,1].map(j=>
  pivotPoint(b,b.x+i*b.w,b.z+j*b.d))))

// Три разделяющие оси отрезка и прямоугольника. Касание угла разрешено.
function clear(a:Point,b:Point){
  return buildings.every(box=>{
    const [x,z]=pivotPoint(box,...a,true), [u,v]=pivotPoint(box,...b,true)
    const dx=u-x,dz=v-z, mx=x+dx/2-box.x,mz=z+dz/2-box.z
    const w=box.w-1e-6,d=box.d-1e-6
    return Math.abs(mx)>=w+Math.abs(dx)/2 || Math.abs(mz)>=d+Math.abs(dz)/2 ||
      Math.abs(mx*dz-mz*dx)>w*Math.abs(dz)+d*Math.abs(dx)
  })
}

const distance=(a:Point,b:Point)=>Math.hypot(b[0]-a[0],b[1]-a[1])

// Снимаем петлю только при обратном ходе за угол. При новом касании ищем
// кратчайший обход от последнего упора, сохраняя сторону захода за здание.
export function leadPath(start:Point,end:Point,bends:Point[]){
  while(bends.length && clear(bends.at(-2) ?? start,end))bends.pop()
  const anchor=bends.at(-1) ?? start
  if(!clear(anchor,end)){
    const nodes=[anchor,...corners,end]
    const cost=nodes.map(()=>Infinity), prev=nodes.map(()=>-1)
    const pending=new Set(nodes.keys())
    cost[0]=0
    while(pending.size){
      let next=-1
      for(const i of pending)if(next<0 || cost[i]<cost[next])next=i
      if(next===nodes.length-1 || cost[next]===Infinity)break
      pending.delete(next)
      for(const i of pending){
        const length=cost[next]+distance(nodes[next],nodes[i])
        if(length<cost[i] && clear(nodes[next],nodes[i])){
          cost[i]=length
          prev[i]=next
        }
      }
    }
    const extra:Point[]=[]
    for(let i=prev.at(-1)!;i>0;i=prev[i])extra.unshift(nodes[i])
    for(const corner of extra){
      const seen=bends.indexOf(corner)
      if(seen<0)bends.push(corner)
      else bends.length=seen+1
    }
  }
  return [start,...bends,end]
}

// Если рама повернулась поперёк шнура, он сначала проходит над верхними
// планками. Длина этого участка определяется выходом луча из габаритов рамы.
function overFrame(cart:Pivot,dx:number,dz:number){
  const c=Math.cos(cart.yaw),s=Math.sin(cart.yaw)
  const [u,,v]=treeInlet
  const exit=(offset:number,dir:number,half:number)=>
    dir===0 ? Infinity : (half-Math.sign(dir)*offset)/Math.abs(dir)
  return Math.min(exit(u,dx*c-dz*s,yardTree.width/2+.055),
    exit(v,dx*s+dz*c,yardTree.depth/2+.055))
}

export function treeLead(pole:XYZ,material:Material){
  const start:Point=[pole[0],pole[2]]
  const bends:Point[]=[]
  const steps=20, rings=1+steps*(corners.length+1)
  const geometry=new BufferGeometry()
  const position=new Float32BufferAttribute(new Float32Array(rings*12),3).setUsage(DynamicDrawUsage)
  const colors:number[]=[], indices:number[]=[]
  for(let i=0;i<rings;i++)for(let j=0;j<4;j++){
    const k=4*i+j,n=4*i+(j+1)%4
    colors.push(...(j===0 ? [.104,.079,.053] : [.024,.021,.017]))
    if(i)indices.push(k-4,n-4,k,k,n-4,n)
  }
  geometry.setAttribute('position',position)
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  const mesh=new Mesh(geometry,material)
  mesh.frustumCulled=false
  let last:Pivot|undefined
  const [u,h,v]=treeInlet
  function update(cart:Pivot=yardTree,sway=0){
    if(cart!==last)bends.length=0
    last=cart
    const end=pivotPoint(cart,cart.x+u,cart.z+v)
    const path=leadPath(start,end,bends)
    let length=0
    for(let i=1;i<path.length;i++)length+=distance(path[i-1],path[i])
    // По мере натяжения на углу шнур сползает к кромке крыши.
    // При касании по касательной поправка нулевая, поэтому нет скачка.
    const sag=Math.min(1.13,length*.12)
    const height=(t:number)=>pole[1]+(h+frameHeight-pole[1])*t-4*t*(1-t)*sag
    let offset=0,ring=0,lower=0
    let paidOut=0,previousY=pole[1]
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],span=distance(a,b)
      if(span<1e-6)continue
      const dx=b[0]-a[0],dz=b[1]-a[1],nx=-dz/span,nz=dx/span
      const next=path[i+1]
      const clearance=next ? 0 : overFrame(cart,-dx/span,-dz/span)
      const startY=height(offset/length)-lower
      let drop=0
      if(next){
        const dot=(dx*(next[0]-b[0])+dz*(next[1]-b[1]))/(span*Math.max(1e-6,distance(b,next)))
        const eave=corners.indexOf(b)<4 ? 2.69 : 2.95
        drop=Math.max(0,height((offset+span)/length)-eave)*Math.min(1,Math.max(0,2*(1-dot)))
      }
      const r=.031
      for(let j=ring ? 1 : 0;j<=steps;j++){
        const f=j/steps,t=(offset+f*span)/length
        const wind=4*f*(1-f)*Math.min(.044,.018*span)*sway
        const x=a[0]+dx*f+nx*wind,z=a[1]+dz*f+nz*wind
        let y=Math.max(2.69,height(t)-lower*(1-f)-drop*f)
        if(!next){
          // При опоре на планку свободно провисает только отрезок до неё.
          const d=span*(1-f)
          const free=Math.max(.001,span-clearance)
          const q=Math.max(0,(d-clearance)/free)
          const above=h+frameHeight-.14*Math.min(1,d/clearance)
          y=Math.max(y,above+(startY-above)*q-4*q*(1-q)*Math.min(.9,free*.093))
        }
        // Считаем длину по дуге с провисанием. Боковые порывы не тянут барабан.
        if(ring)paidOut+=Math.hypot(span/steps,y-previousY)
        previousY=y
        const k=4*ring++
        position.setXYZ(k,x,y+r,z)
        position.setXYZ(k+1,x+nx*r,y,z+nz*r)
        position.setXYZ(k+2,x,y-r,z)
        position.setXYZ(k+3,x-nx*r,y,z-nz*r)
      }
      offset+=span
      lower=drop
    }
    geometry.setDrawRange(0,Math.max(0,ring-1)*24)
    position.needsUpdate=true
    return paidOut
  }
  const parkedLength=update()
  return {mesh,update:(cart?:Pivot,sway=0)=>update(cart,sway)-parkedLength}
}
