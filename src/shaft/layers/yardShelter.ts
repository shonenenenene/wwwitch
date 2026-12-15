import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { regions } from '../cabin/regions.ts'
import { covers, pivotPoint, repairShedSite, yardProps } from '../repairYard.ts'
import { cabin } from '../home.ts'
import { homeX, homeZ } from '../starter.ts'
import { randomSequence } from '../random.ts'
import { print } from './garagePrints.ts'
import { dark, iron, steel, wire } from './machinery.ts'
import { tarpPin, yardTarp } from './yardTarps.ts'

const oxide=0x87523b

type Cover = typeof covers[number]
const cabinBack = homeZ + cabin.back
const cabinFront = homeZ + cabin.front
const clamp = (x:number,left:number,right:number) => Math.min(right,Math.max(left,x))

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
    } else if(index===1) {
      mount=[yardProps.cabinet[0]-.31,Math.min(y,2.526),yardProps.cabinet[1]-side*.433]
    } else if(index===2) {
      mount=[x,y,cabinBack+.029]
    } else if(index===3 && x<homeX-cabin.half) {
      // Выводим крепление из настоящей повёрнутой задней стены гаража.
      const shed=repairShedSite
      const [u]=pivotPoint(shed,x,z,true)
      const [a,c]=pivotPoint(shed,clamp(u,shed.x-shed.width/2+.065,shed.x+shed.width/2-.065),shed.z+shed.depth/2+.065)
      mount=[a,y,c]
    } else if(index===3) {
      mount=[Math.max(x,homeX-cabin.half+.06),y,cabinBack+.029]
    } else if(x<homeX-cabin.half) {
      const shed=repairShedSite
      const [a,c]=pivotPoint(shed,shed.x+shed.width/2+.045,shed.z-shed.depth/2+.41)
      mount=[a,y,c]
    } else {
      mount=[x,y,cabinFront-.035]
    }
    const [a,b,c]=mount
    const base:XYZ=[a,Math.max(2.115,b-(index===0?.12:.29)),c]
    const tip:XYZ=[front[0],front[1]-.033,front[2]]
    const hinge:XYZ=[tip[0]-(tip[0]-x)*.21,tip[1]-.138,tip[2]-(tip[2]-z)*.21]
    m.box(a,b-.09,c,.082,.226,.083,index===2?0x746956:iron)
    m.beam(mount,back,.028,steel)
    m.beam(back,tip,index===0?.028:.035,index===2?0x746956:0x575a4f)
    m.beam(base,hinge,index===2?.046:.033,index===2?0x6a5845:iron)
    m.beam(hinge,tip,.027,iron)
    m.box(tip[0],tip[1]+.014,tip[2],.058,.061,.061,steel)
  }
}

// Козырёк у двери — часть самого вагончика, здесь только навесы двора.
export function yardShelter({metal:m,photos,posters}:Kit) {
  const rand=randomSequence(457)
  const b=m.box.bind(m)
  covers.forEach((cover,index) => {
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
  b(face+.076,1.345,z,.027,.805,.592,iron)
  posters.patch([face+.093,1.345,z],[0,0,-.559],[0,.773,0],print.safety,0xe9dabd)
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
