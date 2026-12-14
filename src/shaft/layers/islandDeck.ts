import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { approach, bulkheadX, gateX, homeX, islandRadius } from '../starter.ts'

type XZ = [number, number]
const pitch = 1.65
const [neck, spine, throat, east] = approach

// Пересечения с окружностью одни и те же у плит и перил. Срезы внутри
// примыканий заполняем плитами, ограждение идёт только по внешнему контуру.
function arc(start: number, end: number): XZ[] {
  const count = Math.ceil((end-start)*islandRadius/pitch)
  return Array.from({ length:count+1 }, (_,i) => {
    const t = start+(end-start)*i/count
    return [homeX+Math.cos(t)*islandRadius,Math.sin(t)*islandRadius]
  })
}

export function islandDeck({ stone, metal }: Pick<Kit, 'stone' | 'metal'>) {
  const left = Math.acos((neck.x0-homeX)/islandRadius)
  const right = Math.acos((neck.x1-homeX)/islandRadius)
  const front = arc(-right,Math.asin(east.z0/islandRadius))
  const rear = arc(Math.asin(east.z1/islandRadius),2*Math.PI-left)
  const p = (a: XZ,y: number): XYZ => [a[0],y,a[1]]
  const deck = 0x9ca79c
  const slab = (edge: XZ[], bottom: number) => {
    const center = edge.reduce<XZ>((s,[x,z]) => [s[0]+x/edge.length,s[1]+z/edge.length],[0,0])
    for (let i=0;i<edge.length;i++) {
      const a=edge[i], b=edge[(i+1)%edge.length]
      stone.planarTriangle(p(center,0),p(b,0),p(a,0),deck,4)
      stone.planarTriangle(p(center,bottom),p(a,bottom),p(b,bottom),0x445047,5)
      stone.quad(p(a,0),p(b,0),p(b,bottom),p(a,bottom),0x69776e,
        Math.hypot(a[0]-b[0],a[1]-b[1])/4,-bottom/4)
    }
  }
  slab([...front,...rear],-1.7)
  slab([[neck.x0,spine.z1],[neck.x1,spine.z1],front[0],rear.at(-1)!],-1)
  slab([front.at(-1)!,[east.x1,east.z0],[east.x1,east.z1],rear[0]],-1)
  slab([[throat.x0,throat.z0],[throat.x1,throat.z0],
    [throat.x1,spine.z0],[throat.x0,spine.z0]],-1)
  slab([[spine.x0,spine.z0],[throat.x0,spine.z0],[throat.x1,spine.z0],[spine.x1,spine.z0],
    [spine.x1,spine.z1],[neck.x0,spine.z1],[spine.x0,spine.z1]],-1)

  // Вершина на каждом повороте общая. Ригели стыкуются внутри стойки,
  // у кабины оставляем зазор под подвижные перила.
  const rail = (line: XZ[]) => {
    const post = ([x,z]: XZ) => {
      metal.box(x,.51,z,.1,1.04,.1,0x56635b)
      metal.box(x,.048,z,.148,.098,.148,0x46534c)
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
        metal.beam(p(last,.48),p(end,.48),.032,0x5d6e65)
        metal.beam(p(last,.98),p(end,.98),.048,0x869288)
        last=end
      }
      a=b
    }
  }
  const sill = -19.58
  rail([[gateX,spine.z0],[throat.x0,spine.z0],[throat.x0,sill]])
  rail([[throat.x1,sill],[throat.x1,spine.z0],[spine.x1,spine.z0],...front,[bulkheadX,east.z0]])
  rail([[bulkheadX,east.z1],...rear,[neck.x0,spine.z1],[gateX,spine.z1]])
}
