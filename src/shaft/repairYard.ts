// Положения во дворе заданы в метрах. Знак поворота совпадает с Three.js rotation.y.
export type YardBox = readonly [x:number, z:number, width:number, depth:number]
export type Pivot = { x:number, z:number, yaw:number }

// По пути к Востоку-3, в стороне от прохода. Табличка (+Z) обращена к лифту.
export const yardTree = { x:31, z:-4.14, yaw:-2.094, width:2.84, depth:1.55 }
const shop = { x:17.24, z:1.43, yaw:-.24, width:4.3, depth:4.3, opening:2.55, wall:.18 }
export const repairShedSite = { ...shop, bench:[shop.x,shop.z+1.58,3.54,.74] as const }
export const toolCase = [shop.x-1.6,shop.z+.527,.695,.539] as const
export const sideBenches = {
  press:[shop.x-1.687,shop.z-.745,.617,1.63],
  tea:[shop.x+1.689,shop.z-.125,.61,2.24],
  stool:[shop.x+1.446,shop.z-1.51,.39,.39],
} as const satisfies Record<string,YardBox>
// Под левым окном. Плед на спинке отстоит от обшивки на 3 см.
export const seatPivot = { x:27.68,z:-.39,yaw:Math.PI }
export const cartPivot = { x:20.14, z:-1.42, yaw:.39 }
// Старый верстак убран. Насос подкатили к стене, бур вынесли ближе к кромке крыши.
const bayX=25.26
export const machineYaw = {compressor:-.19, auger:.43}
// Справа от шин, если смотреть на вагончик со двора. Тени и коллизии повторяют повороты.
export const wasteBins = [
  [bayX+2.7,4.36,.67,.76,-.06],
  [bayX+3.46,4.30,.67,.76,.08],
] as const
export const yardProps = {
  board:[15.87,-3.89,.28,3.54],
  cabinet:[30.20,.615,.69,1.12],
  compressor:[bayX-.59,4.88,1.75,.88],
  auger:[bayX+.97,5.39,.85,.82],
  tyres:[bayX+1.85,4.49,.92,.92],
  sweeper:[29.36,4.16,.51,.68],
  diagnostics:[cartPivot.x,cartPivot.z,1.54,.78],
  seat:[seatPivot.x, seatPivot.z,2.28,.88],
  barrel:[20.89,4.396,.79,.79],
  boxes:[21.86,-.983,.92,.72],
} as const satisfies Record<string,YardBox>

export const seatArmOffset=yardProps.seat[2]/2-.14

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
export const engineerSeat=[...pivotPoint(seatPivot,seatPivot.x,seatPivot.z+.43),.63,.55,seatPivot.yaw] as const
export const propWalls = [
  [...yardProps.seat,seatPivot.yaw],
  [...yardProps.diagnostics,cartPivot.yaw],
  yardProps.barrel, yardProps.boxes,
  yardProps.board, yardProps.cabinet, yardProps.tyres,
  ...wasteBins,
  [...yardProps.compressor,machineYaw.compressor],
  [...yardProps.auger,machineYaw.auger],
  engineerSeat,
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
export const workCover = {x:bayX,z:3.87,dx:0,dz:1,width:3.28,reach:2.18,height:2.61}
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

export function yardInteraction(x:number,z:number,tree:Pivot=yardTree,reachBonus=0) {
  const [u,v] = pivotPoint(shed,x,z,true)
  // Подсказка появляется уже в проходе гаража, но не снаружи и не у верстака.
  if (u<shed.x+1.4 && v>shedFront+.13 && v<shed.z+.82 &&
    Math.hypot(u-receiver.x,(v-receiver.z)*.84)<1.58+reachBonus) return 'radio'
  const [tx,tz]=pivotPoint(tree,x,z,true)
  const dx=Math.max(0,Math.abs(tx-tree.x)-yardTree.width/2)
  const dz=Math.max(0,Math.abs(tz-tree.z)-yardTree.depth/2)
  if (Math.hypot(dx,dz)<1.24+reachBonus) return 'tree'
  return null
}
