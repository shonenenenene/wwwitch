// Положения во дворе заданы в метрах. Знак поворота совпадает с Three.js rotation.y.
export type YardBox = readonly [x:number, z:number, width:number, depth:number]
export type Pivot = { x:number, z:number, yaw:number }

export const yardTree = { x:26.96, z:-2.57, yaw:-1.12, width:2.84, depth:1.55 }
const shop = { x:17.24, z:1.43, yaw:-.24, width:4.3, depth:4.3, opening:2.55, wall:.18 }
export const repairShedSite = { ...shop, bench:[shop.x,shop.z+1.58,3.54,.74] as const }
export const toolCase = [shop.x-1.6,shop.z+.527,.695,.539] as const
export const sideBenches = {
  press:[shop.x-1.687,shop.z-.745,.617,1.63],
  tea:[shop.x+1.689,shop.z-.125,.61,2.24],
  stool:[shop.x+1.446,shop.z-1.51,.39,.39],
} as const satisfies Record<string,YardBox>
const seatX=29.66, seatZ=-2.49
export const seatPivot = { x:seatX,z:seatZ,yaw:Math.atan2(yardTree.x-seatX,yardTree.z-seatZ) }
export const cartPivot = { x:20.14, z:-1.42, yaw:.39 }
export const yardProps = {
  board:[15.87,-3.89,.28,3.54],
  cabinet:[30.20,.615,.69,1.12],
  compressor:[22.03,5.12,1.75,.88],
  auger:[23.39,5.34,.85,.82],
  sawhorses:[25.26,5.31,2.78,.91],
  tyres:[30.14,4.69,.83,.83],
  diagnostics:[cartPivot.x,cartPivot.z,1.54,.78],
  seat:[seatPivot.x, seatPivot.z,2.52,.88],
  timber:[27.92,4.39,2.76,.81],
  barrel:[20.89,4.396,.79,.79],
  boxes:[21.86,-.983,.92,.72],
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
  yardProps.timber, yardProps.barrel, yardProps.boxes,
  yardProps.board, yardProps.cabinet, yardProps.compressor, yardProps.auger, yardProps.sawhorses, yardProps.tyres,
]
export const yardWalls = [
  ...shedWalls.map(([x,z,w,d])=>[...pivotPoint(shed,x,z),w,d,shed.yaw]),
  ...propWalls,
]

// Начало под стеной, направление ската и размеры в метрах.
export const tarps = [
  // От лицевой стороны доски до натянутого края 62–70 см, до креплений 79 см.
  {x:yardProps.board[0]-.05,z:yardProps.board[1],dx:1,dz:0,width:3.78,reach:.98,height:2.55},
  {x:yardProps.cabinet[0]-.55,z:yardProps.cabinet[1],dx:1,dz:0,width:1.42,reach:1.11,height:2.55},
]
// Общая крыша только вдоль задней стенки вагончика.
export const workCover = {x:23.92,z:3.87,dx:0,dz:1,width:6.11,reach:2.34,height:2.61}
export const covers = [...tarps, workCover]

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

export function yardInteraction(x:number,z:number,tree:{x:number,z:number}=yardTree) {
  const [u,v] = pivotPoint(shed,x,z,true)
  if (u<shed.x+1.4 && v<shed.z+.82 && Math.hypot(u-receiver.x,v-receiver.z)<1.09) return 'radio'
  if (Math.abs(u-shed.x)<1.6 && v>shed.z-.24 && v<shed.z+shed.depth/2-shed.wall) return 'shed'
  const [tx,tz]=pivotPoint(yardTree,x-tree.x+yardTree.x,z-tree.z+yardTree.z,true)
  const dx=Math.max(0,Math.abs(tx-yardTree.x)-yardTree.width/2)
  const dz=Math.max(0,Math.abs(tz-yardTree.z)-yardTree.depth/2)
  if (Math.hypot(dx,dz)<.59) return 'tree'
  return null
}
