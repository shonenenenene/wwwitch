import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { regions } from '../cabin/regions.ts'
import { tarps, workCover, yardProps } from '../repairYard.ts'
import { cabin } from '../home.ts'
import { homeZ } from '../starter.ts'
import { randomSequence } from '../random.ts'
import { paper } from '../printAtlas.ts'
import { dark, iron, steel, wire } from './machinery.ts'
import { tarpPin, yardTarp } from './yardTarps.ts'

const oxide=0x87523b

type Cover = typeof tarps[number]
const cabinBack = homeZ + cabin.back

// В местах, где не к чему привязать внешний край, его держит тонкий подкос.
function braceTarp(m:Kit['metal'], cover:Cover, index:number) {
  for(const side of [-1,1] as const) {
    const back = tarpPin(cover,index,side,0)
    const front = tarpPin(cover,index,side,1)
    const [x,y,z] = back
    let mount:XYZ
    if(index===0) {
      // Болты в стойках доски, никаких опор перед объявлениями.
      mount=[yardProps.board[0]+.124,y,z>yardProps.board[1]
        ? yardProps.board[1]+yardProps.board[3]/2-.054
        : yardProps.board[1]-yardProps.board[3]/2+.054]
      m.beam([mount[0],2.386,mount[2]],mount,.061,iron)
    } else {
      mount=[yardProps.cabinet[0]-.31,Math.min(y,2.526),yardProps.cabinet[1]-side*.433]
    }
    const [a,b,c]=mount
    const base:XYZ=[a,Math.max(2.115,b-(index===0?.12:.29)),c]
    const tip:XYZ=[front[0],front[1]-.033,front[2]]
    const hinge:XYZ=[tip[0]-(tip[0]-x)*.21,tip[1]-.138,tip[2]-(tip[2]-z)*.21]
    m.box(a,b-.09,c,.082,.226,.083,iron)
    m.beam(mount,back,.028,steel)
    m.beam(back,tip,index===0?.028:.035,0x575a4f)
    m.beam(base,hinge,.033,iron)
    m.beam(hinge,tip,.027,iron)
    m.box(tip[0],tip[1]+.014,tip[2],.058,.061,.061,steel)
  }
}

// Несколько листов профиля на общей раме. Подкосы вынесены к стене,
// перед столом и баком остаётся проход без стоек.
function workRoof({metal:m,photos}:Kit) {
  const c=workCover
  const edge=c.x-c.width/2
  const y=(v:number)=>c.height-.161*v/c.reach
  const p=(u:number,v:number,h=0):XYZ=>[edge+u,y(v)+h,c.z+v]
  const frame=0x49493e, rim=0x6c6151
  const widths=[1.046,.947,1.116,1.04,.925,c.width-5.074]
  const colours=[0x675949,0x535f5b,0x414f4b,0x76644b,0x54605c,0x545e58]
  let start=0
  for(const [i,w] of widths.entries()){
    const reach=c.reach-[.03,0,.056,.034,.013,.067][i]
    const end=start+w
    const a=p(start,0),b=p(start,reach),d=p(end,reach),e=p(end,0)
    m.quad(a,e,d,b,colours[i])
    photos.patchCorners(b,d,e,a,regions.tin,[0x90744f,0x798479,0x555f58,0x95836e,0x738780,0x6e7667][i])
    m.beam(a,b,.034,frame)
    for(let j=1;j<=4;j++){
      const u=start+w*j/5
      m.beam(p(u,0,.016),p(u,reach,.016),.021,i===3 ? 0x7a6048 : rim)
    }
    m.box(edge+start+w/2,y(reach)-.019,c.z+reach,w,.053,.037,i===1||i===4 ? oxide : rim)
    for(const k of [.1,.88])m.box(...p(start+w*k,reach-.114,.022),.041,.051,.041,steel)
    start=end
  }
  m.beam(p(c.width,0),p(c.width,c.reach-.065),.034,frame)
  for(const v of [.035,c.reach-.122])m.box(...p(c.width/2,v,-.049),c.width+.04,.099,.085,frame)
  for(const u of [.057,1.996,3.892,c.width-.06]){
    const x=edge+u
    m.box(x,2.351,cabinBack+.121,.115,.475,.081,frame)
    m.beam(p(u,0,-.061),p(u,c.reach-.119,-.058),.054,frame)
    m.beam([x,2.177,cabinBack+.163],p(u,1.446,-.067),.043,rim)
    for(const h of [2.251,2.49])m.box(x,h,cabinBack+.173,.051,.051,.026,oxide)
  }
  // Накладка на пробитом листе и два следа от стяжек.
  m.quad(p(2.42,.938,.045),p(2.42,1.35,.045),p(2.986,1.35,.045),p(2.986,.938,.045),0x72644f)
  for(const u of [2.452,2.956])m.beam(p(u,.927,.048),p(u,1.366,.048),.015,oxide)
}

// Козырёк у двери — часть самого вагончика, здесь только навесы двора.
export function yardShelter(kit:Kit) {
  const {metal:m,photos}=kit
  const rand=randomSequence(457)
  const b=m.box.bind(m)
  workRoof(kit)
  tarps.forEach((cover,index) => {
    braceTarp(m,cover,index)
    yardTarp(m,cover,index)
  })

  // Отдельный шкаф на бетонном цоколе у глухой части торца. Дверь открывается во двор.
  const [x,z,w,d]=yardProps.cabinet
  const face=x+w/2
  b(x,.103,z,w+.058,.206,d+.062,0x726f61)
  b(x,.276,z,w-.115,.158,d-.096,dark)
  b(x,1.259,z,w,1.832,d,0x556660)
  b(x,2.182,z,w+.073,.061,d+.052,iron)
  b(face+.012,1.272,z,.04,1.759,d-.065,dark)
  b(face+.044,1.272,z,.04,1.713,d-.102,0x738674)
  photos.patch([face+.066,1.273,z],[0,0,-.984],[0,1.692,0],regions.lino,0x9caea1)
  cabinetSign(m,kit.paper,face,z)
  for(const s of [-1,1]){
    b(face+.084,1.282+s*.589,z+.487,.078,.171,.061,0x86614a)
    b(x-.31,2.272,z+s*.433,.067,.522,.092,iron)
    for(let j=0;j<6;j++)b(face+.076,1.279+s*(.566+j*.039),z,.035,.019,.54,iron)
  }
  b(face+.086,1.074,z-.397,.036,.305,.083,iron)
  b(face+.124,1.077,z-.396,.067,.192,.03,steel)
  for(let i=0;i<31;i++){
    const u=z+(rand()-.5)*.924
    b(face+.071,.458+rand()*.114,u,.014,rand()*.072+.012,.018+rand()*.048,oxide)
  }
  for(const sign of [-1,1]) {
    const u=x-.304,v=z+sign*.309
    wire(m,[[u,1.97,v],[u,2.329,v],[x-.59,2.329,v],[29.628,2.413,v]],.027,dark)
  }
}

// Контур снят с фотографии. Вершины таблички выпрямляют перспективу, фон остаётся за краем.
function cabinetSign(m:Kit['metal'],sheet:Kit['paper'],face:number,z:number){
  const pixels=[[137,57],[33,180],[33,355],[145,473],[330,473],[473,312],[445,103],[286,11]]
  function point(i:number,r:number,lift:number):XYZ {
    const t=(i+.5)*Math.PI/4
    return [face+lift,1.345+r*Math.cos(t),z+r*Math.sin(t)]
  }
  sheet.patchPolygon(pixels.map(([u,v],i)=>[point(i,.351,.099),u/502,v/502]),paper.stop,0xffeee0)
  for(let i=0;i<8;i++){
    const j=i+1
    m.quad(point(i,.362,.096),point(j,.362,.096),point(j,.351,.099),point(i,.351,.099),i%3 ? 0x7d6953 : oxide)
    m.quad(point(i,.362,.068),point(j,.362,.068),point(j,.362,.096),point(i,.362,.096),iron)
  }
  for(const s of [-1,1])m.box(face+.103,1.345+s*.287,z,.017,.024,.024,0x776757)
}
