import type { Batch, XYZ } from '../batch'
import { tree } from '../home.ts'
import { bonsai } from '../bonsai.ts'
import { lift, routeAt, sections } from '../route.ts'

const copper = 0xd48142
const elbow: XYZ = [1.55, .1, -20]

// Трубка огибает платформу снаружи и выходит на правые перила.
export function bridgePipe(metal: Batch) {
  const wall = lift.width / 2 + .12
  const low = lift.bottom + .76
  const bend: XYZ = [wall, .1, elbow[2]]
  const lower: XYZ = [wall, low, -lift.center]
  const outlet: XYZ = [wall, low, -lift.exit - 2]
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

export function greenhouse(metal: Batch, leaves: Batch) {
  const { x, z, width, depth } = tree
  const box = metal.box.bind(metal)
  const steel=0x455353
  box(x,.78,z,width,.14,depth,steel)
  box(x,.88,z,1.15,.06,.65,0x1f2927)
  box(x,.99,z,1.21,.17,.7,0x854731)
  box(x,1.08,z,1.28,.07,.76,0xb85f35)
  box(x,1.12,z,1.18,.025,.67,0x3e3022)
  for(const side of [-1,1]) {
    const u=x+side*.8
    for(const v of [z-.41,z+.41]) box(u,.32,v,.06,1.08,.06,steel)
    box(u,1.65,z-.41,.04,1.65,.04,steel)
    metal.beam([u,2.46,z-.41],[u,2.82,z+.35],.031,steel)
    metal.beam([u,2,z-.41],[u,2.77,z+.25],.017,copper)
  }
  box(x,2.46,z-.41,width,.055,.05,steel)
  box(x,2.82,z+.35,width,.06,.065,steel)
  box(x,2.78,z+.35,1.23,.026,.047,0xffec94)
  // Трубка от дома заканчивается над сухой землёй.
  box(x+.7,.88,z+.18,.05,1.14,.05,copper)
  box(x+.56,1.42,z+.18,.33,.06,.054,copper)
  box(x+.425,1.365,z+.18,.06,.14,.06,copper)
  box(x+.69,1.17,z+.18,.14,.2,.11,steel)
  box(x+.69,1.19,z+.244,.08,.045,.02,0xff431d)
  box(x+.69,.21,z+.18,.052,.25,.052,copper)
  metal.beam([x+.69,.1,z+.18],[1.55,.1,z+.18],.035,copper)
  metal.beam([1.55,.1,z+.18],elbow,.035,copper)
  for(let i=0;i<10;i++) box(1.55,.07,-3.3-i*1.72,.094,.12,.074,steel)

  bonsai(leaves, x, z, copper)
}
