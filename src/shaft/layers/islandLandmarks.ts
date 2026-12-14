import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'
import { bulkheadX, gateX, spineZ } from '../starter.ts'

const iron = 0x444c48, panel = 0x758277, rim = 0x949e8d, dark = 0x252c2a
const warning = 0xb69b60, oxide = 0x80483b

// Horizontal return sheave under the canopy; vertical handwheel on the seal.
function wheel(metal: Batch, center: XYZ, radius: number, horizontal: boolean) {
  const [x,y,z] = center
  const point = (i: number): XYZ => {
    const a = i * Math.PI / 8, offset = radius * Math.cos(a)
    return [horizontal ? x + offset : x, horizontal ? y : y + offset, z + radius * Math.sin(a)]
  }
  for (let i=0; i<16; i++) {
    metal.beam(point(i), point(i+1), radius*.1, horizontal ? iron : warning)
    if (i%2 === 0) metal.beam(center, point(i), radius*.06, horizontal ? panel : rim)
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
  wheel(metal, [x+2.55,5,z], 1, true)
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

function bulkhead({ stone, metal }: Kit) {
  const x = bulkheadX, z = -1
  // The bridge terminates in a ribbed core extending into the fog in both directions.
  stone.box(x+4.57, 0, z, 7, 126, 16, 0x58655f)
  metal.box(x+.61, 2.69, z, .98, 5.62, 5.87, dark)
  for (const side of [-1,1]) {
    const leaf = z+side*1.28, jamb = z+side*3.06, flank = z+side*5.19
    stone.box(x+1.15, 0, z+side*6.86, 2.08, 124, 1.61, 0x69736b)
    metal.box(x+.77, 1.9, flank, .79, 14.6, 3.05, dark)
    for (let row=-2; row<=3; row++) {
      const y = 1.14+row*2.25
      metal.box(x+.52, y, flank, .61, 2.15, 2.83, row%2 ? iron : 0x54605a)
      metal.box(x+.22, y-.77, flank, .22, .18, 2.41, panel)
    }
    metal.box(x+.61, 2.61, jamb, 1.22, 6.12, .98, iron)
    metal.box(x+.14, 2.62, jamb, .35, 5.3, .46, panel)
    metal.box(x+.15, 2.61, leaf, .24, 5.2, 2.48, panel)
    metal.box(x+.07, 2.61, z+side*.35, .13, 5.18, .07, rim)
    metal.box(x+.07, 2.61, z+side*2.15, .16, 5.18, .14, iron)
    metal.box(x+.065, 2.61, z+side*.11, .13, 5.23, .14, dark)
    for (const y of [.47,2.36,4.71]) {
      metal.box(x+.09, y, leaf, .18, .24, 2.29, iron)
      metal.box(x+.07, y, z+side*2.45, .26, .43, 1.03, dark)
      metal.box(x+.07, y, z+side*2.59, .32, .62, .31, rim)
      metal.box(x+.06, y, z+side*.39, .21, .13, .13, dark)
    }
    for (const y of [.57,4.61]) {
      metal.beam([x,2.36,z+side*.65], [x,y,z+side*2.16], .087, iron)
    }
  }
  metal.box(x+.65, 5.78, z, 1.15, 1.16, 7.38, iron)
  metal.box(x+.34, 6.41, z, .86, .27, 7.88, panel)
  metal.box(x+.27, 5.46, z, .51, .43, 5.36, dark)
  metal.box(x+.05, 5.99, z, .12, .13, 2.45, panel)
  for (let i=-5; i<=5; i++) {
    metal.beam([x-.031,5.32,z+i*.45-.1], [x-.031,5.6,z+i*.45+.1], .068, warning)
  }
  // Mechanical seal across the meeting stiles. No lift lights or interaction.
  metal.box(x+.07, 2.36, z, .18, .38, 2.36, dark)
  wheel(metal, [x-.034,2.36,z], .65, false)
  metal.box(x+.01, 2.36, z, .21, .34, .34, oxide)
}

export function islandLandmarks(kit: Kit) {
  cableway(kit)
  bulkhead(kit)
}
