import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { approach, bulkheadX, gateX, homeX, islandRadius, deckHeight, rise, risers, stairRun, starterHeight, tread } from '../starter.ts'

import { serviceGateEnds, serviceRimInset } from '../serviceWalk.ts'

type XZ = [number, number]
const pitch = 1.65, inset = serviceRimInset
const [neck, spine, throat, east] = approach

// У перил и бетона одна схема примыканий, но разные радиусы и ширина проёмов.
function perimeter(offset: number) {
  const radius=islandRadius-offset
  const arc=(start:number,end:number):XZ[]=>{
    const count=Math.ceil((end-start)*islandRadius/pitch) // same angular tessellation for slab and inset rails
    return Array.from({length:count+1},(_,i)=>{
      const t=start+(end-start)*i/count
      return [homeX+Math.cos(t)*radius,Math.sin(t)*radius]
    })
  }
  const left=Math.acos((neck.x0+offset-homeX)/radius)
  const right=Math.acos((neck.x1-offset-homeX)/radius)
  const angle=([x,z]:XZ)=>Math.atan2(z,x-homeX)
  const front=arc(-right,Math.asin((east.z0+offset)/radius))
  const rearNear=arc(Math.asin((east.z1-offset)/radius),angle(serviceGateEnds[0]))
  const rearFar=arc(angle(serviceGateEnds[1]),2*Math.PI-left)
  // Калитку не сдвигаем относительно техспуска. Под её петли продлеваем
  // бетон на тот же отступ, что и у соседних стоек.
  const gate=([x,z]:XZ):XZ=>[
    x+(x-homeX)*(inset-offset)/islandRadius,z+z*(inset-offset)/islandRadius,
  ]
  rearNear[rearNear.length-1]=gate(serviceGateEnds[0])
  rearFar[0]=gate(serviceGateEnds[1])
  return {front,rearNear,rearFar}
}

export function islandDeck({ stone, metal }: Pick<Kit, 'stone' | 'metal'>) {
  const {front,rearNear,rearFar}=perimeter(0)
  // Площадки выравнивают дугу по прямому краю верхней ступени.
  const north=-islandRadius, side=homeX+islandRadius
  front.unshift([neck.x1,north])
  rearFar.push([neck.x0,north])
  front.push([side,east.z0])
  rearNear.unshift([side,east.z1])
  const p = (a: XZ,y: number): XYZ => [a[0],y,a[1]]
  const deck = 0x9ca79c
  const slab = (edge: XZ[], bottom: number, top=0) => {
    const center = edge.reduce<XZ>((s,[x,z]) => [s[0]+x/edge.length,s[1]+z/edge.length],[0,0])
    for (let i=0;i<edge.length;i++) {
      const a=edge[i], b=edge[(i+1)%edge.length]
      stone.planarTriangle(p(center,top),p(b,top),p(a,top),deck,4)
      stone.planarTriangle(p(center,bottom),p(a,bottom),p(b,bottom),0x445047,5)
      stone.quad(p(a,top),p(b,top),p(b,bottom),p(a,bottom),0x69776e,
        Math.hypot(a[0]-b[0],a[1]-b[1])/4,(top-bottom)/4)
    }
  }
  slab([...front,...rearNear,...rearFar],-1.7,deckHeight)
  const foot=north-stairRun, end=side+stairRun
  slab([[neck.x0,spine.z1],[neck.x1,spine.z1],[neck.x1,foot],[neck.x0,foot]],-1)
  slab([[end,east.z0],[east.x1,east.z0],[east.x1,east.z1],[end,east.z1]],-1)
  // Общая высота подступёнка у обоих выходов. Потёртые накладки видны и сверху.
  for(let i=0;i<risers;i++){
    const z=north-i*tread, x=side+i*tread, y=(risers-i)*rise
    if(i<risers-1){
      slab([[neck.x0,z-tread],[neck.x1,z-tread],[neck.x1,z],[neck.x0,z]],-1,y-rise)
      slab([[x,east.z0],[x+tread,east.z0],[x+tread,east.z1],[x,east.z1]],-1,y-rise)
    }
    const strip=(u:number,h:number,w:number,d:number,tint:number)=>{
      metal.box(neck.x0+u,h,z+d,w,.014,.058,tint)
      metal.box(x-d,h,east.z0+u,.058,.014,w,tint)
    }
    strip(3,y+.007,5.95,.053,0x4c5048)
    for(let k=0;k<8;k++){
      const u=.4+k*.74
      strip(u,y+.009,.44,.121,(i+k)%3===0 ? 0x918052 : 0xba9a5c)
      strip(u+.1,y+.008,.58,.208,0x626960)
    }
  }
  slab([[throat.x0,throat.z0],[throat.x1,throat.z0],
    [throat.x1,spine.z0],[throat.x0,spine.z0]],-1)
  slab([[spine.x0,spine.z0],[throat.x0,spine.z0],[throat.x1,spine.z0],[spine.x1,spine.z0],
    [spine.x1,spine.z1],[neck.x0,spine.z1],[spine.x0,spine.z1]],-1)

  // Стойки опираются на площадки, а не на рёбра ступеней.
  const level=([x,z]:XZ)=>starterHeight(x,z)
  const rail = (line: XZ[]) => {
    const post = ([x,z]: XZ) => {
      const floor=level([x,z])
      metal.box(x,floor+.51,z,.1,1.04,.1,0x56635b)
      metal.box(x,floor+.048,z,.148,.098,.148,0x46534c)
    }
    let a = line[0]
    post(a)
    for (const b of line.slice(1)) {
      const dx=b[0]-a[0], dz=b[1]-a[1]
      const n=Math.ceil(Math.hypot(dx,dz)/pitch)
      let last=a
      for (let i=1;i<=n;i++) {
        const end: XZ = i===n ? b : [a[0]+dx*i/n,a[1]+dz*i/n]
        post(end)
        metal.beam(p(last,level(last)+.48),p(end,level(end)+.48),.032,0x5d6e65)
        metal.beam(p(last,level(last)+.98),p(end,level(end)+.98),.048,0x869288)
        last=end
      }
      a=b
    }
  }
  for(const path of islandRailPaths())rail(path)
}

export function islandRailPaths():XZ[][] {
  // Между внешним краем и коллизией 22 см. Даже по диагонали квадратный
  // башмак целиком помещается в этой полосе. В углах одна общая стойка.
  const rim=perimeter(inset), sill=-19.58
  const north=-islandRadius,side=homeX+islandRadius,foot=north-stairRun,end=side+stairRun
  const west=neck.x0+inset, eastSide=neck.x1-inset
  const far=spine.z0+inset, near=spine.z1-inset
  const left=throat.x0+inset, right=throat.x1-inset
  const low=east.z0+inset, high=east.z1-inset
  const landing=tread/2
  return [[[gateX,far],[left,far],[left,sill]],
    [[right,sill],[right,far],[eastSide,far],[eastSide,foot-landing],[eastSide,north+landing],
    ...rim.front,[side-landing,low],[end+landing,low],[bulkheadX,low]],
  // На коротких примыканиях верхнюю стойку уже даёт конец дуги.
    [[bulkheadX,high],[end+landing,high],...rim.rearNear],
    [...rim.rearFar,[west,foot-landing],[west,near],[gateX,near]]]
}
