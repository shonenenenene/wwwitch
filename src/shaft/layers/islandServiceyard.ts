import type { Kit } from '../architecture'
import { bulkheadX, gateX, spineZ } from '../starter.ts'

const frame = 0x535f55
const slot = 0x303c35
const zinc = 0x828b7b
const paint = 0xa39b73

export const serviceBays = [-12, -6, 6, 12, 18].map(x => ({ x, z: spineZ + 2.48 }))

// The trench has a drain at each span and one pipe run, not loose props across the deck.
export function islandServiceyard({ metal }: Pick<Kit, 'metal'>) {
  const edge = spineZ + 2.89
  const runStart = gateX + 1.15
  const runEnd = 22.68
  for (const z of [edge + .18, edge + .48]) {
    metal.beam([runStart,-.52,z], [runEnd,-.52,z], .074, frame)
  }
  for (const {x,z} of serviceBays) {
    metal.box(x,.008,z,.82,.023,.47,frame)
    metal.box(x,.025,z,.72,.012,.37,slot)
    for (let i=-3;i<=3;i++) metal.box(x+i*.09,.033,z,.035,.01,.34,zinc)
    for (const side of [-1,1]) {
      metal.box(x+side*.37,.028,z-.27,.17,.012,.027,paint)
    }
    const joint = x + 1.65
    metal.box(joint,.006,spineZ,.033,.016,5.48,0x69756b)
    metal.box(x,-.57,edge+.3,.16,.13,.8,zinc)
    metal.box(x,-.76,edge,.17,.64,.19,frame)
    metal.beam([x,-.95,edge], [x,-.57,edge+.63], .052,frame)
  }
  // An old shutoff station at the locked boarding side, mounted outside the footway.
  const valveX = gateX + 3.13
  metal.beam([valveX,-.52,edge+.18], [valveX,.86,edge+.18], .075,frame)
  metal.box(valveX,.84,edge+.18,.29,.26,.25,slot)
  metal.box(valveX,.9,edge+.03,.45,.07,.07,0x8d6252)
  metal.box(valveX,.9,edge+.03,.07,.36,.07,0x8d6252)

  // Single unpowered breaker at the bulkhead, aligned with the door instead of a stray crate.
  const terminal = bulkheadX - 2.1
  metal.box(terminal,.78,2.18,.74,.38,.31,slot)
  metal.box(terminal,.8,2.04,.61,.27,.11,frame)
  metal.box(terminal+.17,.86,1.98,.11,.08,.04,0x7d6a53)
  metal.box(terminal,.28,2.21,.09,.66,.09,frame)
  metal.beam([terminal,.96,2.21], [bulkheadX+.06,.96,2.21], .025,slot)
  for (let i=0;i<5;i++){
    const z=-2.56+i*.78
    metal.box(bulkheadX-1.11,.007,z,.085,.014,.39,paint)
  }
}
