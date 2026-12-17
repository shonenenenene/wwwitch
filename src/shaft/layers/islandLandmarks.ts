import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'
import { bulkheadX, gateX, spineZ } from '../starter.ts'
import { drum, wire } from './machinery.ts'

const iron = 0x444c48, panel = 0x758277, rim = 0x949e8d, dark = 0x252c2a
const warning = 0xb69b60, oxide = 0x80483b

// Horizontal return sheave under the cableway canopy.
function returnSheave(metal: Batch, center: XYZ) {
  const [x,y,z] = center
  const point = (i: number): XYZ => {
    const a = i * Math.PI / 8
    return [x + Math.cos(a), y, z + Math.sin(a)]
  }
  for (let i=0; i<16; i++) {
    metal.beam(point(i), point(i+1), .1, iron)
    if (i%2 === 0) metal.beam(center, point(i), .06, panel)
  }
}

function strandedCar(metal: Batch, x: number, z: number) {
  // The long gaps between the uprights are open, not opaque window decals.
  metal.box(x, 2.92, z, 3.78, .23, 2.94, iron)
  metal.box(x, 2.72, z, 3.56, .19, 2.71, panel)
  metal.box(x, .41, z, 3.49, 1.28, 2.64, oxide)
  metal.box(x, 1.06, z, 3.56, .12, 2.7, warning)
  metal.box(x, -.31, z, 3.63, .21, 2.78, dark)
  for (const sign of [-1,1]) {
    const end = x + sign*1.7, side = z + sign*1.28
    metal.box(x, 4.27, z+sign, 1.56, .27, .29, iron)
    metal.box(end, 1.9, z, .1, 1.65, .09, iron)
    metal.box(end, .42, z, .21, .29, 1.17, dark)
    for (const y of [.12,.28,.44,.6]) metal.box(x, y, side, 1.35, .065, .135, dark)
    metal.box(x, 1.9, side, .11, 1.65, .1, iron)
    for (const s of [-1,1]) {
      metal.beam([x+s*.49,4.27,z+sign], [x+s*1.3,3,side], .095, panel)
      metal.box(x+s*1.69, 1.9, side, .17, 1.65, .14, rim)
      metal.box(end, .42, z+s*.73, .19, .23, .17, rim)
    }
  }
}

function cableway({ metal }: Kit) {
  const x = gateX, z = spineZ, car = x-8.5
  // Paired trestles straddle the footway, leaving the full deck free up to the gate.
  metal.box(x+1.6, 6.32, z, 8.6, .25, 7.6, panel)
  metal.box(x+1.6, 6.08, z, 8.33, .24, 7.28, dark)
  for (const side of [-1,1]) {
    metal.box(x+5.33, 5.84, z+side*2.68, .11, .38, 1.22, dark)
    for (let i=-1; i<=1; i++) {
      const mark = z+side*2.68+i*.35
      metal.beam([x+5.4,5.72,mark-.08], [x+5.4,5.97,mark+.08], .066, warning)
    }
  }
  for (const post of [x, x+5]) {
    metal.box(post, -.48, z, .84, .64, 7.18, iron)
    metal.box(post, 5.85, z, .63, .59, 7.08, iron)
    for (const side of [-1,1]) {
      const edge = z + side*3.32
      metal.box(post, 2.57, edge, .53, 6.63, .45, iron)
      metal.box(post, .26, edge, .8, 1.88, .6, panel)
      metal.box(post, 1.17, edge, .86, .16, .64, dark)
      metal.beam([post,3.83,edge], [post,5.75,z+side*1.66], .16, rim)
    }
  }
  for (const side of [-1,1]) {
    const edge = z + side*3.32, line = z + side
    metal.box(x+1.6, 5.54, edge, 8.36, .34, .55, iron)
    metal.beam([x,3.69,edge], [x-2.44,5.59,edge], .16, panel)
    metal.beam([x,1.3,edge], [x+5,5.5,edge], .11, iron)
    metal.box(x-.34, 5.36, line, 2.98, 1.21, .49, iron)
    for (const dx of [-1.4,-.37,.66]) {
      metal.box(x+dx, 4.98, line, .56, .65, .66, panel)
      metal.box(x+dx, 4.95, line, .25, .26, .77, dark)
    }
    const cable: XYZ[] = [
      [x+2.55,5,line], [x-1.6,4.92,line], [car,4.27,line],
      [x-21,3.41,line], [x-36,2.96,line], [x-56,3.27,line],
      [x-85,5.42,line], [x-153,13,line],
    ]
    for (let i=1; i<cable.length; i++) metal.beam(cable[i-1], cable[i], .073, dark)
  }
  metal.box(x+2.55, 5.46, z, .58, 1.25, .58, dark)
  returnSheave(metal, [x+2.55,5,z])
  strandedCar(metal, car, z)

  // Locked boarding gate. The top rail's near face sits exactly on gateX.
  for (const y of [.15,.66,1.24]) metal.box(x-.08, y, z, .16, .12, 6.3, iron)
  for (const offset of [-2.7,-1.34,0,1.34,2.7]) {
    metal.box(x-.1, .61, z+offset, .15, 1.42, .12, panel)
  }
  for (const side of [-1,1]) {
    metal.beam([x-.14,.18,z], [x-.14,1.24,z+side*2.7], .06, rim)
    metal.box(x-.08, 1.24, z+side*1.34, .17, .14, .51, warning)
  }
  metal.box(x, .88, z, .08, .68, 1.09, dark)
  metal.box(x+.05, .88, z, .035, .48, .55, oxide)
  metal.box(x+.07, .88, z, .024, .093, .39, 0xd9d8bd)
}

// Проушины на плите и пилоне. Ось пальца направлена вдоль X, шток идёт вдоль Z.
// Даже нижняя пара сидит целиком снаружи перил, не заужая подход к створкам.
function ram(m: Batch, wall: number, y: number, z: number, side: number) {
  const x=wall-1.92
  const at=(d:number)=>z+side*d
  const gasket=0x1e2926, enamel=0x61746a, chrome=0xb3baac
  for (const [d,depth] of [[3.87,2.03],[6.69,.76]]) {
    const u=at(d)
    // Литая вилка уходит в основание; две косынки опираются на анкеры.
    m.box(x+depth/2,y,u,depth,2.02,1.02,iron)
    for (const s of [-1,1]) {
      m.box(x+.52,y+s*.61,u,1.66,.25,.96,enamel)
      m.beam([x+.15,y+s*.41,u],[x+1.12,y+s*.88,u],.17,panel)
      for (const t of [-1,1]) m.box(x-.34,y+s*.61,u+t*.32,.15,.13,.14,rim)
    }
    drum(m,0,x-.12,y,u,.53,.76,iron,gasket)
    drum(m,0,x-.53,y,u,.39,.17,panel,rim)
    drum(m,0,x-.67,y,u,.235,.18,0x806541,iron)
    m.box(x-.77,y,u,.06,.12,.32,warning)
  }

  // Тёмная манжета отделяет полированный шток от тяжёлой гильзы.
  drum(m,2,x,y,at(4.44),.306,1.02,chrome)
  drum(m,2,x,y,at(4.74),.409,.163,gasket)
  drum(m,2,x,y,at(5.58),.606,1.43,enamel,iron)
  for(const d of [4.95,6.18]) {
    drum(m,2,x,y,at(d),.719,.19,iron,panel)
    drum(m,2,x,y,at(d),.728,.065,d===4.95 ? 0x9b7c49 : rim)
    for (const s of [-1,1]) m.box(x-.48,y+s*.46,at(d),.15,.15,.315,dark)
  }
  for(const s of [-1,1]) {
    m.box(x-.48,y+s*.46,at(5.55),.102,.1,1.22,rim)
    // На каждом этаже от магистрали отходит пара подводов с провисанием.
    const port=s===1 ? 5.29 : 5.89, pipe=s===1 ? 7.44 : 7.83
    m.box(x,y+s*.62,at(port),.24,.23,.22,iron)
    wire(m,[[x,y+s*.69,at(port)],[x,y+s*.93,at(port+.17)],
      [x-.34,y+s*1.065,at(6.53)],[x-.34,y+s*.93,at(pipe-.24)],
      [x-.24,y+s*.67,at(pipe)]],.065,gasket)
    m.box(x-.24,y+s*.67,at(pipe),.27,.28,.26,0x78523e)
  }
}

function bulkhead({ stone, metal }: Kit) {
  const x = bulkheadX, z = -1
  const concrete = 0x929e90, pier = 0x69786d, shadow = 0x36443d
  // Две трёхэтажные пробки утоплены между пилонами. Лицевая плоскость
  // совпадает с коллизией у торца моста, тяжёлые приводы вынесены за перила.
  stone.box(x+6.1,0,z,8,126,22,0x53615a)
  stone.box(x+.34,-1.14,z,3.65,2.2,15.8,pier,6)
  stone.box(x+1.15,31,z,2.1,32,14.4,0x5c6e63)
  metal.box(x+1.98,6.23,z,.38,12.62,11.44,dark)
  metal.box(x+.29,6.2,z,.49,12.4,.51,0x151f1b)
  for (const side of [-1,1]) {
    const at = (offset: number) => z+side*offset
    stone.box(x+1.29,0,at(9.84),2.52,124,1.94,pier)
    stone.box(x+.45,4.2,at(6.86),3.7,22,2.56,pier,6)
    stone.box(x-.93,3.6,at(7.86),1.85,19.5,1.17,0x7e8b7f,6)
    metal.box(x+.46,6.2,at(5.45),2.94,12.53,.39,shadow)
    metal.box(x-1.11,6.2,at(5.48),.25,12.54,.18,iron)

    stone.box(x+.9,6.2,at(2.75),1.8,12.4,5.1,concrete,5.1)
    metal.box(x+.13,6.2,at(.25),.34,12.41,.25,iron)
    metal.box(x-.04,6.2,at(.34),.043,12.41,.074,panel)
    // Два стояка на пилоне проходят через все три яруса до нижней обвязки.
    for(const d of [7.44,7.83]) {
      drum(metal,1,x-2.16,6.15,at(d),.119,12.58,iron)
      for (const y of [-.14,12.44]) metal.box(x-2.04,y,at(d),.61,.39,.33,iron)
      for(const y of [.34,3.99,8.48,11.98]){
        metal.box(x-2.02,y,at(d),.47,.15,.26,dark)
        metal.box(x-2.27,y,at(d),.075,.15,.27,panel)
      }
    }
    for (const y of [1.62,6.2,10.78]) ram(metal,x,y,z,side)
  }

  // Двухметровая перемычка с глубоким теневым швом и остатками сигнальной окраски.
  stone.box(x+.04,13.87,z,4.25,2.38,16.9,pier,6)
  stone.box(x-.36,15.21,z,5.08,.43,17.4,concrete,6)
  metal.box(x-.05,12.53,z,3.4,.27,11.31,dark)
  metal.box(x-2.1,13.81,z,.19,.86,10.61,shadow)
  for (let i=-7;i<=7;i++) {
    const u=z+i*.68
    metal.quad([x-2.21,13.46,u-.3],[x-2.21,13.46,u],[x-2.21,14.16,u+.3],[x-2.21,14.16,u],warning)
  }

  // Подложка таблички «ГЕРМОБЛОК ВОСТОК-3» из sectorSigns.ts.
  metal.box(x-.01,3.55,.47,.049,.89,1.16,iron)
}

export function islandLandmarks(kit: Kit) {
  cableway(kit)
  bulkhead(kit)
}
