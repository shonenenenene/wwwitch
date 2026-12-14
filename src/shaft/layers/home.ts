import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'
import { cabin, desk, tree } from '../home.ts'
import { randomSequence } from '../random.ts'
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

// Каркас, стол и дерево можно переставлять независимо от шахты.
export function trailer({ metal, stone, foliage }: Kit) {
  const box = metal.box.bind(metal)
  const { half, front, back, door } = cabin
  const wall = 0x746556, iron = 0x373c3b, rust = 0xa6552d
  const z = (front + back) / 2
  box(0, 3.24, z, 7.24, .24, 5.45, 0x696051)
  box(0, 1.55, back, half*2, 3.14, .14, wall)
  for (let k=0;k<22;k++) {
    box(0, .002, front + k*.23, 6.84, .012, .223, [0x624634,0x6a4d39,0x574232][k%3])
  }
  for (const sign of [-1,1]) {
    const x = sign*half
    box(x, 1.55, z, .14, 3.14, back-front, wall)
    box(x/2, .11, back-.08, half, .22, .08, iron)
    box(x, 2.95, z, .31, .3, 5.2, iron)
    for (let i=0;i<5;i++) {
      box(x, 1.54, front+i*1.23, .24, 3.14, .11, iron)
      box(x/2, 3.07, front+i*1.23, half, .13, .11, iron)
    }
    const mid = (half+door)/2*sign
    box(mid, .48, front, half-door, .96, .14, wall)
    box(mid, 2.87, front, half-door, .52, .14, wall)
    box(mid, .94, front, half-door, .09, .31, iron)
    box(mid, 2.62, front, half-door, .10, .21, iron)
    box(sign*door, 1.56, front, .16, 3.14, .26, iron)
    box(sign*door, 1.56, front+.14, .074, 3.14, .035, rust)
    box(sign*door, 1.39, front+.17, .044, .24, .04, 0xffb147)
    for (let k=0;k<9;k++) box(sign*(door+.2+k*.27),.46,front-.08,.09,.9,.025,iron)
  }
  box(0, 3.04, front, 2.02,.16,.28, iron)
  box(0, 2.99, front+.15, 1.23,.064,.03, 0xffcc79)
  box(0,.012,front,1.68,.024,.13,0xff9837)
  box(-2.16,1.77,front,2.38,1.66,.14,0x544d42)

  // Койка и закрытый шкаф за спиной.
  box(-1.86,.24,2.16,2.66,.48,1.04,iron)
  box(-1.86,.58,2.16,2.62,.21,1,0xc0ad8e)
  box(-1.56,.74,2.16,1.94,.13,1.02,0x466469)
  box(-2.73,.79,2.16,.63,.24,.8,0xe8d8be)
  box(2.78,1.22,2.13,.94,2.44,1.08,0x526561)
  for (const y of [.36,1.96]) for(let i=0;i<5;i++) box(2.78, y+i*.043,1.58,.51,.019,.04,iron)
  box(3.1,1.2,1.56,.05,.22,.07,0xd18c52)

  // Рабочее место. Экран и клавиши видны уже от входа.
  const x = desk.x
  box(x,.87,desk.z,desk.width,.11,desk.depth,0xad7241)
  for(const sign of [-1,1]) box(x+sign*.82,.42,desk.z,.13,.84,.83,iron)
  box(x,1, -1.76,.67,.15,.44,iron)
  box(x,1.44,-1.76,1.19,.86,.65,0xac9f84)
  box(x,1.44,-1.42,1.06,.74,.07,0x2d3536)
  box(x,1.46,-1.37,.96,.58,.04,0x143032)
  box(x+.4,1.12,-1.37,.07,.022,.03,0x99ffc6)
  box(x,.95,-1.24,.81,.047,.24,0x272a29)
  for (let i=0;i<13;i++) for(let j=0;j<4;j++) {
    box(x-.36+i*.06,.98,-1.32+j*.055,.053,.019,.04, i===12?rust:0x9a9585)
  }
  box(-1.23,.945,-1.4,.45,.04,.5,0x783c23)
  for (let i=0;i<2;i++) {
    const page=-1.34+.222*i
    box(page,.976,-1.4,.21,.025,.46,0xe2cc9c)
    for(let k=0;k<7;k++) box(page,.991,-1.55+k*.04,k===6?.07:.15,.004,.008,0x806344)
  }
  box(-2.66,1.04,-1.4,.16,.22,.16,0xe0d4b5)
  box(-2.66,1.15,-1.4,.13,.012,.13,0x392920)
  box(x,2.16,-1.92,2.14,.08,.42,iron)
  for (let k=0;k<6;k++) box(-2.8+k*.135,2.38,-1.92,.116,.34,.32,[rust,0x675945,0x989079][k%3])
  box(x,2.10,-1.81,1.52,.053,.085,0xffc36a)
  stone.box(0,-.12,-2.36,6.99,.23,.22,0x737168)
  greenhouse(metal,foliage)
}

function greenhouse(metal: Batch, leaves: Batch) {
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

  const rand = randomSequence(117)
  const point = (a:number,b:number,c=0):XYZ => [x+a,b,z+c]
  function branch(radius:number,...points:XYZ[]) {
    for(let i=1;i<points.length;i++){
      const a=points[i-1], b=points[i]
      leaves.beam(a,b,radius,0x37291e)
      leaves.beam([a[0],a[1],a[2]+radius],[b[0],b[1],b[2]+radius],radius*.21,0x59422e)
      radius*=.84
    }
  }
  for (let i=0;i<8;i++) branch(.052,point(-.07,1.21),point(Math.cos(i)*.27,1.13,Math.sin(i)*.21))
  branch(.126,point(-.06,1.1),point(-.13,1.32),point(.09,1.55),point(-.02,1.76),point(.15,1.97),point(.07,2.15))
  branch(.059,point(-.01,1.44),point(-.31,1.51),point(-.48,1.69))
  branch(.047,point(.04,1.68),point(.36,1.73),point(.46,1.91))
  branch(.038,point(.07,1.85),point(-.22,1.94),point(-.29,2.07))
  for(let k=0;k<4;k++){
    const h=1.34+k*.051, a=-.11+k*.048
    leaves.beam(point(a-.07,h+.01,.055),point(a+.06,h-.012,.1),.01,copper)
  }
  // Низкие асимметричные ярусы кроны.
  for(const [a,b,r] of [[-.48,1.7,.32],[.44,1.92,.32],[-.27,2.06,.26],[.11,2.23,.37],[.02,1.88,.18]]) {
    for(let i=0;i<190;i++) {
      const t=rand()*6.28, d=Math.sqrt(rand())
      const u=a+Math.sin(t)*r*d, v=Math.cos(t)*r*.77*d
      const h=b+r*(.33*(1-d*d)+rand()*.28-.16)
      const w=.026+rand()*.028
      const color=[0x47692d,0x729833,0x99b82c,0xcbd947,0xf6e77a][Math.floor((h-b)/r*4+rand()+1)]
      leaves.quad(point(u-w,h,v),point(u,h+.026,v+w),point(u+w,h+.022,v),point(u,h-.021,v-w),color)
    }
  }
}
