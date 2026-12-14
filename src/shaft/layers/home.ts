import type { Batch, XYZ } from '../batch'
import { yardTree } from '../repairYard.ts'
import { lift, routeAt, sections } from '../route.ts'
import { homeX, spineZ } from '../starter.ts'

const copper = 0xd48142
const elbow: XYZ = [1.55, .1, -20]

// Трубка огибает платформу снаружи и выходит на правые перила.
export function bridgePipe(metal: Batch) {
  const wall = lift.width / 2 + .12
  const low = lift.bottom + .76
  const bend: XYZ = [wall, .1, elbow[2]]
  const lower: XYZ = [wall, low, -lift.center]
  const outlet: XYZ = [wall, low, -lift.exit - 2]
  const serviceTurn: XYZ = [1.55,.1,spineZ]
  metal.beam([homeX+1.55,.1,spineZ],serviceTurn,.035,copper)
  const treeTapZ = yardTree.z+.52
  const treeTapX = yardTree.x+yardTree.width/2
  // The line drops into the deck to avoid crossing the main doorway at foot height.
  const supply = [[homeX+1.55,.1,spineZ],[homeX+1.55,.095,treeTapZ],
    [homeX+1.55,-.21,treeTapZ],[treeTapX+.57,-.21,treeTapZ],
    [treeTapX+.57,.095,treeTapZ],[treeTapX,.095,treeTapZ]] as const
  for(const x of [homeX+1.55,treeTapX+.57]) metal.box(x,.01,treeTapZ,.26,.027,.29,0x59645b)
  for(let i=1;i<supply.length;i++){
    metal.beam([...supply[i-1]],[...supply[i]],.029,0xb18050)
    const [x,y,z]=supply[i]
    metal.box(x,y-.05,z,.12,.1,.10,0x536057)
  }
  metal.beam(serviceTurn,elbow,.035,copper)
  metal.beam(elbow, bend, .04, copper)
  metal.beam(bend, [wall, .1, -lift.center], .04, copper)
  metal.beam([wall, .1, -lift.center], lower, .04, copper)
  metal.beam(lower, outlet, .04, copper)

  const edge = (s: number): XYZ => {
    const { x, y, width } = routeAt(s)
    return [x + width / 2 - .16, y + .76, -s]
  }
  const end = 112
  metal.beam(outlet, edge(-outlet[2]), .04, copper)
  for (const span of sections) {
    if (span.s < lift.exit || span.s >= end) continue
    const start = Math.max(span.s, -outlet[2])
    metal.beam(edge(start), edge(span.to), .04, copper)
    const posts = Math.ceil((span.to - span.s) / 4)
    for (let i = 0; i < posts; i++) {
      const [x,y,z] = edge(span.s + i * (span.to - span.s) / posts)
      if (-z >= start) metal.box(x+.07,y,z,.26,.12,.08,0x737170)
    }
  }
  const [x,y,z] = edge(end)
  metal.beam([x,y,z], [x,lift.bottom,z], .04, copper)
  metal.box(x,lift.bottom+.07,z,.22,.14,.22,0x515557)
}
