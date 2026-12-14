import type { Kit } from '../architecture'
import type { XYZ } from '../batch'

const shadow = 0x141d1b, steel = 0x42514b, coping = 0x899487
const pitch = 3.8, apron = 2.8
const normals = { east: [1, 0], west: [-1, 0], south: [0, 1], north: [0, -1] }
type Point = (u: number, y: number, v: number) => XYZ
type Socket = (y: number) => { joint: XYZ, footing: XYZ }

// Четыре марша между двумя служебными галереями. Верх последней ступени
// совпадает с настилом; площадка за ней ведёт и в дверь, и на следующий марш.
function staircase({ stone, metal }: Kit, point: Point, alongX: boolean) {
  const box = (u: number, y: number, v: number, w: number, h: number, d: number,
    tint: number, batch = metal) =>
    batch.box(...point(u,y,v), alongX ? w : d, h, alongX ? d : w, tint)
  const run = apron, outer = 4.4
  for (let row=-2; row<=2; row++) {
    const y = row*pitch, dir = row%2 ? -1 : 1
    const u = -dir*pitch
    box(u,y-.16,3.6,2,.32,1.6,coping,stone)
    box(u,y+.99,outer,2,.09,.09,coping)
    box(u-dir,y+.5,outer,.09,1,.09,steel)
    box(u-dir,y+.99,3.6,.09,.09,1.6,coping)
    if (row === 2) break
    const rise = pitch/20
    for (let j=0; j<20; j++) {
      box(dir*(j-9.5)*run/10,y+(j+.5)*rise,3.6,run/10,rise,1.6,coping)
    }
    for (const v of [apron+.08,outer-.08]) {
      metal.beam(point(-dir*run,y-.16,v),point(dir*run,y+pitch-.16,v),.15,steel)
    }
    metal.beam(point(-dir*run,y+1,outer),point(dir*run,y+pitch+1,outer),.065,coping)
    for (const k of [-1,0,1]) box(k*dir*run,y+(k+1)*pitch/2+.5,outer,.09,1,.09,steel)
  }
}

// Локальные оси: u вдоль фасада, v от стены. На одной сетке чередуются
// жилые секции с лоджиями, лестничные клетки и глухие технические ядра.
function wing(kit: Kit, x: number, z: number, face: keyof typeof normals, bays: number,
  kind: 'gallery' | 'stair' | 'plant', exit?: -1 | 0 | 1): Socket {
  const { stone, metal } = kit
  const [nx,nz] = normals[face]
  const point: Point = (u,y,v) => [x+nz*u+nx*v,y,z-nx*u+nz*v]
  const block = (u: number, y: number, v: number, w: number, h: number, d: number,
    tint: number, batch = stone) =>
    batch.box(...point(u,y,v), nz ? w : d, h, nz ? d : w, tint, 2*pitch)
  const pane = (u: number, low: number, high: number, w: number, v: number, tint: number) =>
    metal.quad(point(u-w/2,low,v), point(u+w/2,low,v), point(u+w/2,high,v), point(u-w/2,high,v), tint)

  const edge = bays*pitch/2, half = edge+.6
  block(0,0,-5,2*half,208,10,kind==='plant' ? 0x53615b : 0x67756c)
  for (let i=0; i<=bays; i++) {
    const end = i===0 || i===bays
    const depth = end ? 1 : kind==='plant' ? 1.35 : .46
    block(i*pitch-edge,0,depth/2,end ? 1.2 : .43,208,depth,0x758175)
  }
  // Два стояка на торцевом ребре, стяжка под каждым техническим этажом.
  const riser = exit===1 ? -edge : edge
  for (const du of [-.21,.21]) block(riser+du,0,1.12,.24,208,.26,steel,metal)

  for (let row=-6; row<=10; row++) {
    const y = row*pitch, service = (row+2)%4===0
    const landing = kind==='stair' && Math.abs(row)<=2
    const entrance = landing ? (row%2 ? 1 : -1)*pitch : bays%2 ? 0 : -pitch/2
    if (service) {
      block(riser,y-1.47,1.16,1.08,.21,.38,0x58645e,metal)
      block(0,y-.34,apron/2,2*half,.68,apron,0x7b877c)
      block(0,y-.91,apron/2,2*half,.46,1.86,steel)
    } else if (kind==='plant') {
      continue
    } else {
      const w = kind==='gallery' ? (bays-2)*pitch : 2*half
      const depth = kind==='gallery' ? 1.62 : apron
      block(0,y-.16,depth/2,w,.32,depth,0x747f74)
      if (kind==='gallery') block(0,y+.44,depth-.14,w,.88,.28,0x839085)
    }

    for (let i=0; i<bays; i++) {
      const u = (i-(bays-1)/2)*pitch
      if ((landing || service) && Math.abs(u-entrance)<.01) {
        pane(u,y,y+2.35,1.4,.045,shadow)
        pane(u,y+1.32,y+2.09,.98,.08,0x31403a)
        if (landing && row===0) block(u,y+2.53,.2,1.03,.15,.4,0xe2c188,metal)
      } else {
        pane(u,y+.96,y+2.64,2.77,.045,shadow)
        pane(u,y+.96,y+2.64,.11,.08,steel)
      }
    }

    if (!service && kind!=='stair') continue
    const guard = (a: number,b: number) => {
      const posts = Math.ceil((b-a)/2.65)
      block((a+b)/2,y+1.04,apron-.06,b-a,.11,.11,coping,metal)
      for (let k=0; k<=posts; k++) block(a+(b-a)*k/posts,y+.52,apron-.06,.09,1.04,.09,steel,metal)
    }
    // Не проводить перила насквозь через выход на мост или марш.
    if (landing || (exit===0 && Math.abs(row)===2)) {
      const opening = landing ? 1 : apron/2
      guard(-half,entrance-opening)
      guard(entrance+opening,half)
    } else guard(-half,half)
  }
  if (kind==='stair') staircase(kit,point,!!nz)
  return y => ({
    joint: exit ? point(exit*half,y,apron/2) : point(0,y,apron),
    footing: point((exit ?? 0)*edge,y-3.85,.2),
  })
}

// Пролёт не задаётся отдельным прямоугольником на глаз: его концы —
// кромки двух галерей одного уровня, подкосы упираются в сами корпуса.
function crossing({ stone,metal }: Kit, from: Socket, to: Socket, row: number) {
  const a = from(row*pitch), b = to(row*pitch)
  const [x,y,z] = a.joint
  const dx = b.joint[0]-x, dz = b.joint[2]-z
  const length = Math.hypot(dx,dz)
  const point: Point = (u,h,v) => [x+(dx*u-dz*v)/length,y+h,z+(dz*u+dx*v)/length]
  const beam = (h: number,height: number,depth: number,tint: number) =>
    stone.box(...point(length/2,h,0), dx ? length : depth, height, dx ? depth : length,tint,2*pitch)
  beam(-.34,.68,apron,0x7b877c)
  beam(-.91,.46,1.86,steel)
  metal.beam(a.footing,point(2.6,-1,0),.34,steel)
  metal.beam(b.footing,point(length-2.6,-1,0),.34,steel)
  const posts = Math.ceil(length/2.65)
  for (const side of [-1,1]) {
    const v = side*(apron/2-.06)
    metal.beam(point(0,1.04,v),point(length,1.04,v),.073,coping)
    for (let i=0; i<=posts; i++) {
      const u = i*length/posts
      metal.beam(point(u,0,v),point(u,1.04,v),.063,steel)
    }
  }

  if (row!==(dz ? 2 : 6)) return
  // Пучок на двух подвесах, а не случайные диагонали поперёк фасада.
  for (const u of [0,length]) metal.box(...point(u,-1.41,1.08),.34,1.56,.36,steel)
  for (let strand=0; strand<3; strand++) {
    const sag = dz ? .63 : 1.47 + strand*.17
    const cable = (t: number) => point(length*t,-1.57-strand*.23-4*t*(1-t)*sag,1.08)
    for (let i=0; i<10; i++) metal.beam(cable(i/10),cable((i+1)/10),strand ? .058 : .103,shadow)
  }
}

export function islandBackdrop(kit: Kit) {
  // Отступ за краем островка раскрывает дальние порталы; у середины нет
  // моста на высоте взгляда. Два сохранившихся пролёта читаются далеко внизу
  // и сверху, а крытый технический корпус на правом фланге нарушает симметрию.
  const left = wing(kit,16,-36,'south',3,'stair',1)
  const right = wing(kit,45,-36,'south',5,'gallery',-1)
  for (const row of [-2,6]) crossing(kit,left,right,row)
  wing(kit,56.9,-22.3,'west',4,'plant')
  const {stone,metal} = kit
  stone.box(48.4,11.3,-32.6,9.85,3.8,4.4,0x4f6058,6)
  stone.box(48.4,13.43,-32.12,10.38,.49,5.25,0x6a766a,6)
  for (let k=0;k<6;k++){
    const x=44.8+k*1.41
    metal.box(x,11.55,-30.33,1.18,2.4,.15,0x35443d)
    for (let j=0;j<5;j++) metal.box(x,10.82+j*.34,-30.22,1.04,.082,.14,0x697568)
  }
  for(const x of [44.25,52.5]) {
    metal.beam([x,9.5,-30.45], [x,6.6,-35.72], .24,0x43554c)
  }

  const rear = wing(kit,43.5,24,'north',5,'plant',1)
  const returnWing = wing(kit,16,24,'north',3,'gallery',-1)
  crossing(kit,rear,returnWing,2)
  wing(kit,4.6,6,'east',5,'stair')

  // Два встречных выхода над канаткой. Кабина и тросы проходят под ними.
  const south = wing(kit,-32,-30,'south',5,'gallery',0)
  const north = wing(kit,-32,-2,'north',5,'plant',0)
  for (const row of [-2,2]) crossing(kit,south,north,row)

  // На дальних стенах остаются только крупные вертикальные рёбра.
  for (const [x,z,w,d] of [[35,-48,13,16],[66,-34,22,17],[69,18,18,25],
    [33,52,29,21],[-9,40,19,22],[-47,9,23,29],[-56,-35,23,18]]) {
    kit.stone.box(x,0,z,w,272,d,0x55635b,12)
    for (let i=-1; i<=1; i++) kit.stone.box(x+w*i/3,0,z,2.3,292,d+4,0x495a51,9)
  }
}
