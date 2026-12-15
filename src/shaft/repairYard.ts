// Положения во дворе заданы в метрах. Знак поворота совпадает с Three.js rotation.y.
export type YardBox = readonly [x:number, z:number, width:number, depth:number]
export type Pivot = { x:number, z:number, yaw:number }

export const yardTree = { x:28.72, z:-2.93, width:2.72, depth:2.38 }
const shop = { x:17.24, z:1.43, yaw:-.24, width:4.3, depth:4.3, opening:2.55, wall:.18 }
export const repairShedSite = { ...shop, bench:[shop.x,shop.z+1.58,3.54,.74] as const }
export const toolCase = [shop.x-1.6,shop.z+.527,.695,.539] as const
export const sideBenches = {
  press:[shop.x-1.687,shop.z-.745,.617,1.63],
  tea:[shop.x+1.689,shop.z-.125,.61,2.24],
  stool:[shop.x+1.446,shop.z-1.51,.39,.39],
} as const satisfies Record<string,YardBox>
export const seatPivot = { x:31.46, z:-1.84, yaw:-1.88 }
export const cartPivot = { x:20.3, z:-1.6, yaw:-.37 }
export const yardProps = {
  board:[15.87,-3.89,.28,3.54],
  cabinet:[30.20,.615,.69,1.12],
  compressor:[18.59,5.04,1.75,.88],
  auger:[20.16,5.4,.85,.82],
  sawhorses:[24.97,5.31,2.78,.91],
  tyres:[30.14,4.69,.83,.83],
  refuse:[16.51,5.08,1.52,1.12],
  diagnostics:[cartPivot.x,cartPivot.z,1.54,.78],
  seat:[seatPivot.x, seatPivot.z,2.52,.88],
  timber:[27.92,4.39,2.76,.81],
  barrel:[21.1,4.57,.79,.79],
  boxes:[21.87,-1.52,.92,.72],
} as const satisfies Record<string,YardBox>

export function pivotPoint(p:Pivot, x:number, z:number, inverse=false) {
  const c=Math.cos(p.yaw), s=Math.sin(p.yaw)*(inverse ? -1 : 1)
  return [p.x+(x-p.x)*c+(z-p.z)*s,p.z-(x-p.x)*s+(z-p.z)*c] as const
}

const [tableX,tableZ]=sideBenches.tea
export const receiver = {
  x:tableX, z:tableZ+.69,
  world:pivotPoint(shop,tableX,tableZ+.69),
}

const shed = repairShedSite
export const shedFront = shed.z-shed.depth/2
const jamb = (shed.width-shed.opening)/2
const shedWalls: YardBox[] = [
  [shed.x,shed.z+shed.depth/2,shed.width,shed.wall],
  [shed.x+.90,shed.z+shed.depth/2+.24,1.74,.41], // бухты на задней стене
  [shed.x+1.691,shedFront-.18,.61,.283], // куртка у ворот
  [shed.x-shed.width/2,shed.z,shed.wall,shed.depth],
  [shed.x+shed.width/2,shed.z,shed.wall,shed.depth],
  [shed.x-(shed.opening+jamb)/2,shedFront,jamb,shed.wall],
  [shed.x+(shed.opening+jamb)/2,shedFront,jamb,shed.wall],
  shed.bench,
  toolCase, ...Object.values(sideBenches),
]
export const propWalls = [
  [...yardProps.seat,seatPivot.yaw],
  [...yardProps.diagnostics,cartPivot.yaw],
  yardProps.refuse, yardProps.timber, yardProps.barrel, yardProps.boxes,
  yardProps.board, yardProps.cabinet, yardProps.compressor, yardProps.auger, yardProps.sawhorses, yardProps.tyres,
]
export const yardWalls = [
  [yardTree.x,yardTree.z,yardTree.width,yardTree.depth],
  ...shedWalls.map(([x,z,w,d])=>[...pivotPoint(shed,x,z),w,d,shed.yaw]),
  ...propWalls,
]

// Начало под стеной, направление ската и размеры в метрах.
export const covers = [
  // От лицевой стороны доски до натянутого края 62–70 см, до креплений 79 см.
  {x:yardProps.board[0]-.05,z:yardProps.board[1],dx:1,dz:0,width:3.78,reach:.98,height:2.55},
  {x:yardProps.cabinet[0]-.55,z:yardProps.cabinet[1],dx:1,dz:0,width:1.42,reach:1.11,height:2.55},
  // Стол под задним карнизом, компрессор с буром между гаражом и углом вагончика.
  {x:yardProps.sawhorses[0]+.085,z:3.87,dx:0,dz:1,width:3.28,reach:2.14,height:2.61},
  {x:19.165,z:4.13,dx:0,dz:1,width:3.32,reach:1.91,height:2.56},
  // Левый угол вынесен к гаражу, чтобы накрыть развёрнутую тележку целиком.
  {x:20.925,z:-.445,dx:0,dz:-1,width:3.37,reach:1.98,height:2.575},
]

export function underCover(x:number,z:number) {
  return covers.some(c=>{
    const distance=(x-c.x)*c.dx+(z-c.z)*c.dz
    const lateral=(x-c.x)*c.dz-(z-c.z)*c.dx
    return distance>-.12 && distance<c.reach+.12 && Math.abs(lateral)<c.width*.5+.12
  })
}

export function underShed(x:number,z:number) {
  const [u,v] = pivotPoint(shed,x,z,true)
  return Math.abs(u-shed.x)<shed.width/2+.1 && v>shedFront-.33 && v<shed.z+shed.depth/2+.14
}

export function yardInteraction(x: number,z: number) {
  const [u,v] = pivotPoint(shed,x,z,true)
  if (u<shed.x+1.4 && v<shed.z+.82 && Math.hypot(u-receiver.x,v-receiver.z)<1.09) return 'radio'
  if (Math.abs(u-shed.x)<1.6 && v>shed.z-.24 && v<shed.z+shed.depth/2-shed.wall) return 'shed'
  if (Math.hypot(x-yardTree.x,z-yardTree.z)<2.38) return 'tree'
  return null
}
