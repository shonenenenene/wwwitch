import type { Assembly, XYZ } from './parts.ts'
import { dark, drum, iron, steel, Parts } from './parts.ts'
import { regions } from '../../src/shaft/cabin/regions.ts'
import { receiver } from '../../src/shaft/repairYard.ts'
import { deck, woofer } from '../../src/shaft/layers/turntable.ts'
import { print } from '../../src/shaft/layers/garagePrints.ts'

// Фасад чайного стола смотрит вдоль −X, правая колонка находится со стороны +Z.
const {x,z}=receiver
const graphite=0x202323, rim=0xbeb9a3, sienna=0xc57655
export const indicator:XYZ=[x-.137,.947,z+.214]

// По пропорциям Edifier R1280T, без съёмных грилей. Панель усилителя только справа.
function speaker(kit:Assembly,v:number) {
  const {metal:m,photos,posters}=kit
  const cone=new Parts(kit,'woofer')
  // 164 × 262 × 218 мм. Смещены к слушателю, чтобы не задеть раскосы полки.
  const u=x+.044, front=u-.109
  m.box(u,.871,v,.166,.014,.14,dark)
  m.cast(u,1.009,v,.218,.262,.164,0x85563a,.008)
  m.box(front,1.009,v,.014,.26,.148,0x464846)
  m.box(u,1.14,v,.2,.002,.146,graphite)
  for(const s of [-1,1]){
    photos.patch([u,1.009,v+s*.083],[s*.202,0,0],[0,.244,0],regions.oak,0xc1895c)
    for(const dy of [-.099,.103])drum(m,0,front-.008,1.009+dy,v+s*.062,.005,.004,graphite,0x111515)
  }
  // Подвес и диффузор сходятся на одной окружности без нахлёста лицевых поверхностей.
  const {y,seamRadius:r}=woofer
  drum(m,0,front-.01,y,v,.068,.007,iron,0x242627,24)
  m.lathe([front,y,v],[[r,-.029],[.059,-.031],[.062,-.023],[.062,-.012],[r,-.012]],graphite,24)
  // Рёбра и купол утоплены в непрерывный профиль, а не наложены поверх конуса.
  cone.lathe([front,y,v],[[.022,-.021],[.028,-.021],[.031,-.024],[.033,-.0225],
    [.039,-.024],[.041,-.027],[.043,-.0255],[.049,-.027],[r,-.029],[r,-.016],[.022,-.016]],0x81827b,24)
  cone.lathe([front,y,v],[[0,-.033],[.012,-.03],[.022,-.021],[.022,-.016],[0,-.016]],0x1d1e20,24)
  // Отверстие фазоинвертора и пищалка с защитной перемычкой.
  const tw=v+.021, port=v-.048
  drum(m,0,front-.011,1.085,tw,.04,.01,graphite,0x303334,18)
  m.lathe([front,1.085,tw],[[0,-.017],[.013,-.017],[.032,-.024],[.032,-.014],[0,-.014]],0x515354,18)
  drum(m,0,front-.023,1.085,tw,.012,.011,graphite,0x16181a,12)
  m.box(front-.031,1.085,tw,.003,.002,.066,0x767975)
  drum(m,0,front-.01,1.06,port,.024,.007,steel,0x111416,14)
  m.lathe([front,1.06,port],[[.019,-.012],[.022,-.019],[.024,-.018],[.024,-.009],[.019,-.009]],graphite,14)
  drum(m,0,front-.01,1.103,port,.013,.006,iron,graphite)
  for(const a of [-1,1])for(const b of [-1,1]){
    drum(m,0,front-.015,y+a*.046,v+b*.046,.0035,.004,iron,steel,6)
    drum(m,0,front-.017,1.085+a*.025,tw+b*.025,.0025,.004,iron,steel,6)
  }
  posters.patch([front-.009,.892,v],[0,0,.048],[0,.013,0],print.edifier)
  if(v>z){
    const panel=v+.086
    m.cast(u-.035,1.054,panel,.074,.148,.007,graphite,.003)
    for(const h of [1.025,1.056,1.087]){
      drum(m,2,u-.036,h,panel+.005,.013,.013,dark,0x3e403d,12)
      m.box(u-.036,h+.009,panel+.012,.002,.008,.002,rim)
    }
    drum(m,2,u-.036,.999,panel+.004,.0025,.003,0xa0c872)
  }
  m.cable([[u+.108,.911,v],[x+.184,.879,v],[x+.178,.87,z+(v-z)*.71],
    [x+.163,.883,z+(v-z)*.53],[x+.14,.901,z+(v-z)*.49]],.004,dark)
}

function recordShelf({metal:m}:Assembly) {
  const mid=z+.096
  m.box(x+.172,1.179,mid,.148,.019,.548,iron)
  m.box(x+.102,1.198,mid,.012,.038,.548,steel)
  for(const s of [-1,1]){
    const v=mid+s*.247
    m.box(x+.237,1.25,v,.013,.222,.022,iron)
    m.beam([x+.117,1.172,v],[x+.237,1.107,v],.008,iron)
  }
  // Конверты — подвижные модели сцены; в GLB остаётся только конструкция полки.
}

// Пропорции и расположение органов управления Technics SL-1200G.
function drive({metal:m,posters}:Assembly){
  for(const s of [-1,1])for(const t of [-1,1]){
    const u=x-.04+s*.146,v=z+t*.189
    drum(m,1,u,.875,v,.03,.022,graphite)
    drum(m,1,u,.885,v,.028,.006,steel)
  }
  m.cast(x-.04,.904,z,.36,.038,.443,graphite,.008)
  m.box(x-.04,.923,z,.365,.006,.446,iron)
  m.cast(x-.04,.935,z,.372,.018,.453,rim,.004)

  // Полированный обод, насечки стробоскопа, латунная кромка и резиновый мат.
  const cx=deck.spindleX, cz=deck.spindleZ
  drum(m,1,cx,.949,cz,.166,.01,steel,graphite,48)
  drum(m,1,cx,.959,cz,.164,.012,graphite,0x292c2f,48)
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24
    const u=cx+.164*Math.cos(a),v=cz+.164*Math.sin(a)
    m.box(u,.96,v,.004,i%4 ? .004 : .008,.004,rim)
  }
  drum(m,1,cx,.966,cz,.157,.004,0xcc9c51,0xd1a458,48)
  drum(m,1,cx,.971,cz,.153,.006,0x1e2221,0x121414,48)
  posters.disc([cx,deck.grooveY,cz],.15,print.vinyl)
  drum(m,1,cx,.98,cz,.0038,.012,steel,rim)

  // Слева питание, пуск и 33/45, справа шкала коррекции скорости и ползунок.
  drum(m,1,x-.151,.952,z-.205,.015,.016,iron,rim,12)
  m.box(x-.151,.961,z-.213,.002,.003,.009,graphite)
  m.box(x-.199,.947,z-.194,.035,.006,.042,graphite)
  m.box(x-.199,.951,z-.194,.031,.004,.038,0xd3cfc1)
  for(let i=0;i<2;i++){
    const v=z-.154+i*.027
    m.box(x-.211,.947,v,.011,.006,.025,dark)
    m.box(x-.211,.951,v,.008,.003,.022,steel)
    m.box(x-.211,.953,v+.006,.003,.002,.006,i===0 ? 0x86c4d1 : iron)
  }
  drum(m,1,x-.202,.957,z+.029,.007,.026,steel,rim)
  m.box(x-.118,.946,z+.185,.118,.004,.02,steel)
  m.box(x-.118,.948,z+.185,.112,.002,.004,graphite)
  for(let i=-4;i<=4;i++)m.box(x-.118+i*.013,.945,z+.171,.0015,.002,i%2 ? .006 : .01,iron)
  m.box(x-.118,.953,z+.185,.018,.01,.021,iron)
  m.box(x-.118,.959,z+.185,.012,.003,.022,rim)
  m.box(x-.118,.961,z+.185,.002,.002,.021,graphite)
  drum(m,1,indicator[0],.946,indicator[2],.009,.005,graphite,0x652e16)
  posters.patch([x-.206,.946,z+.126],[0,0,.114],[.021,0,0],print.deck)
}

function tonearm(kit:Assembly){
  const m=kit.metal, arm=new Parts(kit,'arm')
  const {pivotX:u,pivotZ:v,pivotY:h,reach,grooveY}=deck
  drum(m,1,u,.95,v,.05,.012,steel,iron,20)
  drum(m,1,u,.959,v,.04,.011,graphite,steel,20)
  drum(m,1,u,.978,v,.028,.03,iron,rim,16)
  drum(m,1,u,1.001,v,.015,.02,steel)
  // Рычаг микролифта и вилка фиксатора остаются на шасси.
  drum(m,1,u-.015,.977,v+.038,.011,.041,iron,rim)
  m.beam([u-.012,.98,v+.037],[u-.051,1.003,v+.048],.003,steel)
  m.beam([u-.04,.997,v+.045],[u-.059,1.007,v+.05],.004,graphite)
  drum(m,1,u-.087,.976,v+.016,.005,.064,iron)
  m.box(u-.087,1.006,v+.016,.012,.006,.023,graphite)
  for(const s of [-1,1])m.box(u-.087,1.011,v+.016+s*.01,.011,.009,.003,graphite)

  // Система координат покоя: от оси подшипника до кончика иглы ровно 234 мм по −X.
  drum(arm,2,u,h,v,.01,.056,steel,graphite,12)
  for(const s of [-1,1]){
    arm.box(u,.997,v+s*.023,.012,.036,.009,rim)
    drum(arm,2,u,h,v+s*.028,.007,.004,graphite,steel)
  }
  arm.cable([[u+.07,h,v],[u,h,v],[u-.045,h,v+.003],[u-.087,h,v+.016],
    [u-.121,h,v+.026],[u-.151,h,v+.029],[u-.176,h,v+.024],[u-.211,h,v+.0095]],.005,0xd8d5c9)
  drum(arm,0,u+.052,h,v,.018,.029,steel,rim,16)
  drum(arm,0,u+.036,h,v,.018,.007,graphite,iron,16)
  drum(arm,0,u+.067,h,v,.013,.004,iron,steel,16)
  // Головка развёрнута по касательной к канавке. Снизу кантилевер и алмазное остриё.
  const tip=u-reach
  arm.solid([tip+.015,h,v+.0062],'box(.044,.018,.009) | rot(0,0,-22.5)',graphite)
  for(const s of [-1,1])drum(arm,1,tip+.013-s*.002,h+.005,v+.0054+s*.005,.002,.003,steel)
  arm.solid([tip+.009,.998,v+.0037],'box(.024,.015,.017) | rot(0,0,-22.5)',sienna)
  arm.solid([tip+.006,.987,v+.0025],'box(.016,.012,.006) | rot(0,0,-22.5)',graphite)
  arm.beam([tip+.009,.985,v+.0037],[tip,.978,v],.0016,steel)
  drum(arm,1,tip,grooveY+.0015,v,.0009,.003,rim)
  arm.beam([tip+.018,h,v+.014],[tip+.01,h+.005,v+.034],.0025,rim)
  arm.box(tip+.01,h+.005,v+.034,.012,.004,.006,rim)
}

export function turntable(kit:Assembly) {
  for(const s of [-1,1])speaker(kit,z+s*woofer.side)
  drive(kit)
  tonearm(kit)
  recordShelf(kit)
}
