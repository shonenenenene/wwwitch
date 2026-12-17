import type { Kit } from '../architecture'
import { kitTable, landingEnd as end } from '../liftLanding.ts'
import { lift } from '../route.ts'
import { drum, wire } from './machinery.ts'

const dark=0x232e2e, pine=0x4e6059, zinc=0x929889, rust=0x9d6943, ivory=0xded1ae
const base=lift.bottom
const span=end-lift.exit, center=-(end+lift.exit)/2
const stand=kitTable.x, z=-kitTable.s
const width=kitTable.depth, depth=kitTable.right-kitTable.left
const boardZ=z-depth/2+.052
export const stationYaw=-Math.PI/2
export const posterCenter = [kitTable.right-.109,base+2.214,z] as const
export const posterSize = [.874,1.121] as const

// Небольшой шлюз до сужения моста. Пол принадлежит blackDeck, за обшивкой
// остаются шахтные направляющие. Проход вдоль оси свободен для автотура.
export function landingHall({stone,metal:m}:Pick<Kit,'stone'|'metal'>) {
  stone.box(0,base+3.89,center,5.55,.47,span,0x646e6a,3.8)
  for(const sign of [-1,1]){
    const x=(offset:number)=>sign*(lift.width/2-offset)
    stone.box(x(-.127),base+1.85,center,.32,3.7,span,0x798275,3.3)
    m.box(x(.096),base+.212,center,.136,.406,span,dark)
    m.box(x(.073),base+.833,center,.082,.907,span,pine)
    m.box(x(.128),base+1.268,center,.042,.053,span,zinc)
    for(const dx of [.31,.54])m.beam([x(dx),base+3.442,-lift.exit],[x(dx),base+3.442,-end],.095,pine)
    for(const station of [lift.exit+.12,37.79,40.31,end-.13]){
      const z=-station
      m.box(x(.097),base+1.77,z,.176,3.54,.21,dark)
      m.box(x(.168),base+1.82,z,.063,3.21,.084,zinc)
      m.box(x(1.25),base+3.51,z,2.50,.24,.21,dark)
      m.box(x(.12),base+1.16,z,.184,.307,.278,pine)
      m.box(x(.183),base+1.184,z,.066,.132,.133,rust)
    }
  }

  // Закрытый щит вентиляции слева, воздуховод с парой механических задвижек.
  for(const z of [-38.68,-39.62]){
    m.box(-2.397,base+2.027,z,.184,1.312,.906,dark)
    m.box(-2.305,base+2.027,z,.067,1.236,.827,pine)
    m.box(-2.265,base+2.131,z,.027,.819,.666,dark)
    for(let i=0;i<9;i++)m.box(-2.245,base+1.787+i*.084,z,.06,.044,.627,zinc)
    m.box(-2.243,base+1.526,z+.241,.054,.064,.159,rust)
    wire(m,[[-2.37,base+2.56,z],[-2.37,base+3.02,z],[-2.19,base+3.39,z]],.034,dark)
  }
  for(const z of [-36.3,-36.57]){
    drum(m,1,2.366,base+1.81,z,.058,3.56,0x705543)
    for(const y of [.72,1.884,2.74])drum(m,1,2.366,base+y,z,.09,.064,zinc)
  }

  m.rotatedY(stand,z,stationYaw,()=>workStation(m))
}

// В осях столешницы: передняя кромка смотрит в проход, щит вдоль стены.
function workStation(m:Kit['metal']) {
  const top=base+kitTable.height
  // Тяжёлый раскройный стол из гнутого листа. По краям обжат тёмным профилем.
  m.box(stand,top-.064,z,width,.08,depth,dark)
  m.box(stand,top-.012,z,width-.032,.024,depth-.024,0x788170)
  m.box(stand,top-.089,z+depth/2,.006+width,.026,.024,zinc)
  m.box(stand,top-.177,z+depth/2-.078,width-.13,.146,.069,pine)
  for(const dx of [-1,1]){
    const legX=stand+dx*(width/2-.092)
    for(const dz of [-1,1]){
      const legZ=z+dz*(depth/2-.092)
      m.box(legX,base+.397,legZ,.076,.785,.076,pine)
      m.box(legX,base+.061,legZ,.114,.122,.114,dark)
      m.box(legX,top-.136,legZ,.113,.141,.113,zinc)
    }
    m.box(legX,base+.217,z,.066,.061,depth-.112,pine)
    m.beam([legX,base+.22,z+depth*.39],[legX,top-.156,z-depth*.39],.035,dark)
  }
  m.box(stand,base+.236,z,width-.11,.037,depth-.148,dark)
  for(const x of [stand-.399,stand+.399]){
    m.box(x,base+.429,z+.12,.688,.35,.573,0x625e4f)
    m.box(x,base+.573,z+.12,.715,.073,.596,0x84775f)
    m.box(x,base+.445,z+.414,.24,.098,.024,dark)
    for(const off of [-.21,.21])m.box(x+off,base+.553,z+.426,.061,.118,.043,zinc)
  }

  // Щит за сумкой и металлическая рамка типографского плаката.
  m.box(stand,base+1.533,boardZ-.035,width,.07+3.012,.07,pine)
  for(const dx of [-1,1]){
    m.box(stand+dx*(width/2-.04),base+1.56,boardZ,.067,3.112,.104,dark)
    for(const y of [1.71,2.14,2.57])m.box(stand+dx*.74,base+y,boardZ+.016,.255,.035,.038,zinc)
  }
  m.box(stand,posterCenter[1],boardZ+.021,posterSize[0]+.064,posterSize[1]+.067,.053,dark)
  for(const x of [stand-.409,stand+.409])for(const y of [posterCenter[1]-.53,posterCenter[1]+.53]){
    m.box(x,y,boardZ+.06,.022,.021,.015,0x62594d)
  }
  // Небольшая лампа рабочего места и защитная скоба, не маяк в самой шахте.
  m.box(stand,base+3.034,z-.276,width,.159,.681,dark)
  m.box(stand,base+2.989,z+.068,width,.129,.036,zinc)
  m.box(stand,base+2.915,z-.154,1.352,.132,.176,0xffe6b4)
  for(let i=-3;i<=3;i++)m.box(stand+i*.211,base+2.912,z-.154,.018,.178,.234,pine)
  wire(m,[[stand+.688,base+3.039,z-.24],[stand+.847,base+3.36,z-.24],[stand+.847,base+3.454,z-.24]],.034,dark)

  // Единственная банка с хомутами и журнал на кромке.
  const x=stand+.716, tin=z-.188
  drum(m,1,x,top+.139,tin,.09,.281,0x939c8a)
  for(const h of [.044,.231])drum(m,1,x,top+h,tin,.094,.021,rust)
  drum(m,1,x,top+.291,tin,.071,.036,dark)
  drum(m,1,x,top+.311,tin,.051,.011,zinc)
  m.rotatedY(x,z+.326,-.11,()=>{
    m.box(x,top+.026,z+.326,.317,.045,.36,0x69543f)
    m.box(x,top+.051,z+.326,.281,.014,.327,ivory)
    for(let i=0;i<6;i++)m.box(x-.023,top+.06,z+.247+i*.033,.179-i*.012,.004,.008,pine)
    m.box(x+.089,top+.068,z+.31,.014,.015,.25,rust)
  })

  // Переносной газоанализатор. Стрелка под стеклом, решётка и скоба-ручка.
  const meter=stand-.742, front=z-.064
  m.rotatedY(meter,front,-.19,()=>{
    m.box(meter,top+.158,front-.118,.304,.316,.236,dark)
    m.box(meter,top+.169,front,.269,.274,.021,0xb88441)
    m.box(meter,top+.224,front+.014,.222,.122,.019,dark)
    m.box(meter,top+.224,front+.026,.203,.105,.009,ivory)
    for(let i=0;i<9;i++)m.box(meter-.084+i*.021,top+.255,front+.033,.005,i%2?.014:.023,.004,dark)
    m.beam([meter,top+.18,front+.035],[meter-.067,top+.249,front+.035],.008,0xb54429)
    for(let i=0;i<4;i++)m.box(meter-.046,top+.068+i*.02,front+.014,.126,.009,.009,dark)
    drum(m,2,meter+.073,top+.101,front+.031,.036,.057,dark,zinc)
    for(const d of [-1,1])m.box(meter+d*.108,top+.353,front-.117,.022,.089,.023,zinc)
    m.box(meter,top+.398,front-.117,.237,.027,.029,dark)
  })
}
