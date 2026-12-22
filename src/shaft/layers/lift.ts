import type { Kit } from '../architecture'
import { Group, type Material } from 'three'
import { Batch } from '../batch.ts'
import type { Weather } from '../journey.ts'
import { randomSequence } from '../random.ts'
import { lift } from '../route.ts'
import { consoleFrame, mountLiftConsole } from './liftConsole.ts'

const half = lift.width / 2
const length = lift.exit - lift.entry
const front = -lift.exit
const railLow = lift.bottom - 4.8, railHigh = 6.9
const guideHeight = railHigh - railLow, guideMiddle = (railHigh + railLow) * .5

// Пока кабина наверху, бетонный простенок скрывает мост и небо шахты.
export function liftShaft({ stone, metal }: Kit) {
  const lintel = lift.bottom + 5.6
  stone.box(0, lintel + 14, front - 2, 14, 28, 4, 0x70716b, 5)
  stone.box(0, lintel + .26, front - 2, 14, .52, 4.12, 0x414442)
  // Не выносить подпорные блоки сквозь криволинейную стенку наружу.
  stone.box(0, -21.5, -lift.entry + .35, 5.1, 41.8, .7, 0x565854)
  stone.box(0, 7.3, -lift.center, 7.4, 3, length, 0x494c49)
  for (const sign of [-1, 1]) {
    const x = sign * half
    stone.box(x + sign * .9, guideMiddle, -lift.center, .7, guideHeight + 4, length, 0x62625f, 6)
    stone.box(x + sign * 2.25, guideMiddle, front - 2, 4.5, guideHeight, 4, 0x767a78, 6)
    for (const z of [front + .55, -lift.entry - .55]) {
      metal.box(x + sign * .34, guideMiddle, z, .43, guideHeight, .52, 0x292c2d)
      metal.box(x + sign * .12, guideMiddle, z, .1, guideHeight, .2, 0x8e9394)
    }
    for (let i = 0; i < 3; i++) {
      metal.box(x + sign * .38, guideMiddle, -lift.center + i * .24, .085, guideHeight, .085, 0x303030)
    }
    for (let y = lift.bottom; y <= 4; y += 2) {
      metal.box(x + sign * .38, y, -lift.center, .18, .16, length, 0x363739)
      metal.box(x + sign * .05, y, front + .55, .08, .11, .26, 0xffaa52)
    }
    for (let y = lift.bottom + 1.2, level = 0; y < 5; y += 4.25, level++) {
      const railX = x + sign * .245
      for (const z of [front+.55,-lift.entry-.55]) {
        metal.box(railX,y,z,.22,.38,.53,0x44494a)
        for (const dz of [-.19,.19]) metal.box(railX-sign*.115,y+.12,z+dz,.028,.082,.092,0x7d8179)
      }
      metal.box(x + sign * .17,y,-lift.center,.18,.69,.92,0x2d3536)
      metal.box(x + sign * .073,y,-lift.center,.018,.54,.73,0x8d7556)
      for(let i=0;i<level%4+1;i++) metal.box(x + sign * .059,y-.16+i*.104,-lift.center,.012,.026,.64,0xd7b67c)
    }
  }
}

const iron=0x303736, seam=0x171f20, lead=0x485352, brass=0xb3824a, edge=0x82877e
const centerZ=-lift.center
const inlet=-lift.entry
const head=3.62

// Единственная половина раздвижного затвора. Все четыре экземпляра используют
// один буфер. Непрерывный стальной лист под филёнками закрывает тонкие стыки.
function door(leaf:Batch){
  leaf.box(half/2,head/2,0,half+.01,head+.04,.099,seam)
  // Outer face seen from the yard while the interlock is engaged.
  leaf.box(1.25,1.81,-.055,2.4,3.54,.02,0x737973)
  leaf.box(.061,1.8,-.095,.108,3.57,.087,iron)
  leaf.box(.139,1.8,-.085,.025,3.54,.054,brass)
  for(const y of [.42,1.46,2.24,3.19]){
    leaf.box(1.25,y,-.083,2.22,.11,.058,lead)
    for(const x of [.21,2.29])leaf.box(x,y,-.118,.052,.054,.028,edge)
  }
  leaf.box(1.26,1.84,-.082,2.16,.27,.045,seam)
  for(let i=0;i<7;i++){
    const x=.25+i*.29,z=-.106
    leaf.quad([x,1.73,z],[x+.12,1.95,z],[x+.25,1.95,z],[x+.13,1.73,z],0xd4a15b)
  }
  leaf.box(1.25,1.8,.061,2.38,3.54,.034,0x646e69)
  leaf.box(.056,1.8,.082,.102,3.57,.087,iron)
  leaf.box(.118,1.8,.089,.019,3.54,.061,0x9b866a)
  leaf.box(2.24,1.81,.101,.24,3.46,.079,lead)
  leaf.box(2.23,1.81,.144,.052,3.39,.015,0x859086)
  // Прокат, выштамповки, рама уплотнителя и металлические накладки.
  for(const [y,h] of [[.49,.79],[1.99,1.48],[3.14,.55]]){
    leaf.box(1.145,y,.088,1.87,h,.04,0x383f3d)
    leaf.box(1.145,y,.109,1.77,h-.088,.021,0x737973)
    leaf.box(1.145,y-h/2+.033,.132,1.86,.037,.025,edge)
    for(const x of [.255,2.035])for(const dy of [-1,1]){
      leaf.box(x,y+dy*(h/2-.055),.127,.047,.045,.037,0x9b9b8c)
    }
  }
  for(const y of [.31,.59,1.54,2.23,3.17]){
    leaf.box(.164,y,.134,.266,.144,.064,0x454947)
    leaf.box(.181,y,.173,.147,.079,.023,0x807d6d)
    leaf.box(.17,y,.191,.037,.046,.017,iron)
  }
  for(let i=0;i<5;i++){
    leaf.box(1.14,3+i*.069,.123,1.18,.047,.012,seam)
    leaf.box(1.14,3.026+i*.069,.144,1.21,.021,.036,0x888d80)
  }
  leaf.box(1.169,1.064,.117,2.032,.267,.082,seam)
  for(let i=0;i<7;i++){
    const x=.174+.278*i, z=.159
    leaf.quad([x,.958,z],[x+.129,.958,z],[x+.261,1.169,z],[x+.132,1.169,z],i===3?0xb28449:0xd19c56)
  }
  // Две половины крашеного знака опускаются вместе с кабиной.
  for(const y of [1.50,1.92]){
    leaf.quad([.308,y,.123],[1.351,y+.442,.123],[1.351,y+.62,.123],[.308,y+.178,.123],0xd0b779)
  }
  const rng=randomSequence(1732)
  for(let i=0;i<50;i++){
    const x=.32+rng()*1.57,y=1.33+rng()*1.26,h=.006+rng()*.021
    leaf.quad([x,y,.126],[x+.014,y-.002,.126],[x+.032+rng()*.038,y+h,.126],[x+.021,y+h,.126],i%4?0x535e59:0x9f9e89)
  }
  // Узкая механическая линейка у обеих кромок двери.
  leaf.box(1.738,1.994,.132,.276,1.402,.056,iron)
  leaf.box(1.678,1.994,.162,.083,1.326,.024,seam)
  for(let i=0;i<=12;i++){
    const w=i%3===0 ? .096 : .051
    leaf.box(1.733+w/2,1.396+i*.10,.168,w,.016,.02,i%3?edge:0xe6d5aa)
  }
}

export function liftCar(deck:Batch, gate:Batch, glass?:Batch) {
  deck.box(0,-.42,centerZ,lift.width,.8,length,0x282b2c)
  for(let i=0;i<12;i++){
    const z=inlet-(i+.5)*length/12
    deck.box(0,-.035,z,lift.width,.07,length/12-.014,i%2 ? 0x484e4d : 0x414746)
    for(const sign of [-1,1]){
      deck.box(sign*1.998,.011,z,.105,.017,.24,i%2 ? 0x9a7954 : 0x383c3b)
      for(const dz of [-.09,.09])deck.box(sign*1.998,.024,z+dz,.029,.009,.031,0x92908a)
    }
  }
  deck.box(0,head+.1,centerZ,lift.width,.22,length,iron)
  for(const sign of [-1,1]){
    const x=(offset:number)=>sign*(half-offset)
    deck.box(x(.055),head/2,centerZ,.11,head+.05,length,seam)
    deck.box(x(.39),.006,centerZ,.059,.012,length,brass)
    deck.box(x(.176),.19,centerZ,.148,.38,length-.5,iron)
    for(let i=0;i<5;i++){
      const z=centerZ+(i-2)*1.088
      deck.box(x(.133),1.812,z,.052,3.52,1.065,i%2 ? 0x636e68 : 0x59645f)
      deck.box(x(.17),.775,z,.044,.889,1.021,lead)
      deck.box(x(.18),2.869,z,.063,.95,1.022,iron)
      for(let j=0;j<4;j++)deck.box(x(.21),2.539+j*.084,z,.031,.042,.76,0x616b65)
      deck.box(x(.197),1.803,z+.526,.116,3.45,.086,iron)
      deck.box(x(.264),1.924,z+.526,.022,2.87,.032,edge)
      deck.box(x(.258),1.116,z,.175,.1,.132,iron)
      for(const y of [.435,2.317])deck.box(x(.26),y,z+.526,.039,.08,.102,brass)
    }
    deck.box(x(.33),1.116,centerZ,.067,.077,length-.76,0xbf9958)
    deck.box(x(.32),1.116,centerZ,.08,.54,.32,iron)
    deck.box(x(.373),1.153,centerZ,.036,.347,.245,lead)
    for(let i=0;i<3;i++)glass?.box(x(.398),1.054+i*.094,centerZ,.018,.032,.096,i===2?0xe29248:0x67866e)
    for(const z of [front+.334,inlet-.334]){
      deck.box(x(.181),head/2,z,.33,head,.178,iron)
      deck.box(x(.318),1.882,z,.087,2.28,.182,seam)
      glass?.box(x(.365),1.879,z,.021,2.194,.058,0xedc281)
      for(let i=0;i<5;i++)deck.box(x(.376),.789+i*.546,z,.027,.039,.211,lead)
    }
    // Потолочные балки и закрытые светильники с защитной решёткой.
    for(const z of [inlet-.105,front+.105]){
      deck.box(sign*1.2175,3.47,z,2.435,.31,.188,lead)
      deck.box(sign*1.23,.01,z,2.46,.023,.24,edge)
    }
    for(const dz of [-1.77,0,1.77]){
      const z=centerZ+dz
      deck.box(sign*1.15,3.492,z,2.3,.157,.157,lead)
      deck.beam([x(.16),3.124,z],[x(.68),3.529,z],.085,iron)
    }
    deck.box(x(1.57),3.5,centerZ,.408,.18,2.94,seam)
    glass?.box(x(1.57),3.384,centerZ,.30,.094,2.75,0xffe6c1)
    for(let i=-5;i<=5;i++)deck.box(x(1.57),3.359,centerZ+i*.269,.42,.094,.035,iron)
    for(const dx of [-.121,.121])deck.box(x(1.57+dx),3.317,centerZ,.018,.026,2.72,iron)
  }
  consoleFrame(deck)
  door(gate)
}

// Верхняя и нижняя посадки на противоположных концах. Ход створок
// и счётчик глубины вычисляются из той же позы, что и камера обзора.
export function mountLiftCar(parent:Group, metal:Material, lens:Material) {
  const car=new Group(), lamps=new Group(), panel=new Group(), indicator=new Group()
  const deck=new Batch(), leaf=new Batch(), glass=new Batch(), marker=new Batch()
  liftCar(deck,leaf,glass)
  deck.attach(car,metal)
  glass.attach(lamps,lens)
  leaf.attach(panel,metal)
  marker.box(1.685,2.6,.19,.171,.071,.017,0xff9f41)
  marker.attach(indicator,lens)
  const instruments=new Group();instruments.name='Lift electrical instruments';car.add(instruments)
  lamps.name='Lift powered ceiling glass'
  const updateConsole=mountLiftConsole(instruments)
  car.name='TransferCar'
  car.add(lamps)
  parent.add(car)
  const doors=[-1,1].flatMap(sign=>[true,false].map(exit=>{
    const mesh=panel.clone(), pointer=indicator.clone()
    mesh.position.z=exit ? front+.083 : inlet-.083
    mesh.scale.set(sign,1,exit ? 1 : -1)
    mesh.add(pointer)
    car.add(mesh)
    return {mesh,pointer,sign,exit}
  }))
  return ({descent,gate,entryOpen,s}:Weather,voltage=1)=>{
    const energized=voltage>.5 || descent>.001
    instruments.visible=energized
    car.position.y=lift.bottom*descent
    if(energized)updateConsole?.(descent,s)
    lamps.visible=energized&&s<lift.exit+3
    for(const {mesh,pointer,sign,exit} of doors){
      const amount=exit ? gate : entryOpen
      mesh.position.x=sign*(half+.01)*amount
      mesh.visible=amount<1
      pointer.position.y=-1.2*descent
      pointer.visible=lamps.visible
    }
  }
}
