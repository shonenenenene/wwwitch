import type { Assembly } from './parts.ts'
import { drum, wire, dark, iron, steel } from './parts.ts'
import { repairShedSite as shed } from '../../src/shaft/repairYard.ts'
import { benchVise, wrenchStamp } from './handTools.ts'
import { print } from '../../src/shaft/layers/garagePrints.ts'

const charcoal=0x202723, zinc=0xacae9d
type XY=[number,number]

function spannerRack(kit:Assembly,x:number,z:number) {
  const m=kit.metal
  const jaw:XY[]=[
    [-.022,.056],[-.046,.03],[-.057,.001],[-.052,-.026],[-.03,-.051],
    [-.028,-.006],[0,.011],[.028,-.006],[.03,-.051],[.052,-.026],
    [.057,.001],[.046,.03],[.022,.056],
  ]
  for(let i=0;i<4;i++){
    const u=x-.622-i*.181, k=.765+i*.154
    const v=z-.111, top=1.773, end=top-(.297+i*.054)
    const circle=(r:number,n:number):XY[]=>Array.from({length:n},(_,j)=>{
      const a=j*Math.PI*2/n
      return [r*k*Math.cos(a),r*k*Math.sin(a)]
    })
    m.box(u,top+.011,z-.063,.017,.021,.162,dark)
    m.box(u,top+.022,v-.028,.02,.034,.017,iron)
    m.plate(u,top,v,.023,steel,circle(.038,12),circle(.023,6))
    m.plate(u,top,v-.012,.004,0xe3dece,circle(.036,12),circle(.025,6))
    const r=.017*k
    m.plate(u,end,v,.018,0xa7aaa0,[
      [-r*1.39,.035],[-r,.087],[-r,top-end-.062],[-r*1.32,top-end-.022],
      [r*1.32,top-end-.022],[r,top-end-.062],[r,.087],[r*1.39,.035],
    ])
    const length=top-end-.165
    m.box(u,end+.099+length*.5,v-.01,r*1.14,length,.004,0x737e74)
    for(const side of [-1,1])m.box(u+side*r*.77,end+.096+length*.5,v-.01,.003,length,.004,0xddd8c9)
    wrenchStamp(kit,i,u,end,v,k)
    // Рожок повёрнут относительно рукоятки. Грани зева идут параллельно.
    m.plate(u+.012*k,end,v,.026,0xc7c9bc,jaw.map(([a,b])=>[k*(a*.966-b*.259),k*(a*.259+b*.966)]))
  }
}

// Переносной стенд с щитовым амперметром 144 × 144 мм.
// Двигатель разобран: оба провода сняты, на циферблате 0 А.
function testStand({metal:m,posters}:Assembly,x:number,z:number){
  const front=z-.095
  for(const s of [-1,1]) for(const q of [-1,1]){
    drum(m,1,x+s*.108,.962,z+q*.067,.014,.02,charcoal)
    drum(m,2,x+s*.122,1.08+q*.083,front-.005,.005,.006,zinc)
  }
  m.cast(x,1.08,z,.286,.216,.19,0x496057,.013)
  wire(m,[[x-.077,1.185,z],[x-.069,1.232,z],[x+.069,1.232,z],[x+.077,1.185,z]],.009,charcoal)
  m.cast(x+.035,1.08,front-.005,.144,.144,.014,0x1d201f,.004)
  posters.patch([x+.035,1.08,front-.014],[-.134,0,0],[0,.134,0],print.ammeter)
  for(const s of [-1,1]){
    const y=1.08+s*.045, color=s>0 ? 0xb3422b : charcoal
    drum(m,2,x-.084,y,front-.01,.021,.022,color)
    drum(m,2,x-.084,y,front-.022,.011,.004,zinc)
    drum(m,2,x-.084,y,front-.025,.006,.003,0x121414)
    const u=x-.285, h=.961+(s+1)*.006
    const points=Array.from({length:19},(_,i):[number,number,number]=>{
      const a=i*.45, r=.092+.013*s
      return [u+r*Math.cos(a),h+i*.0008,z+r*Math.sin(a)]
    })
    m.cable(points,.005,color)
    m.beam(points[0],[u+.09+s*.013,h,z-.077],.01,color)
    m.beam([u+.09+s*.013,h,z-.077],[u+.09+s*.013,h,z-.103],.003,zinc)
  }
}

export function workbench(kit:Assembly) {
  const {metal,stone}=kit
  const [x,z,width,depth] = shed.bench
  const box = metal.box.bind(metal)
  const wallZ = shed.z+(shed.depth-shed.wall)/2
  stone.box(x,.9,z,width,.1,depth,0xae9065,1.3)
  box(x,.804,z,width-.033,.101,depth-.066,iron)
  box(x,.203,z,width-.12,.078,depth-.08,iron)
  for (const s of [-1,1]) {
    const post = x+s*(width/2-.09)
    for (const t of [-1,1]) box(post,.415,z+t*(depth/2-.088),.082,.82,.082,iron)
    box(post,1.672,wallZ-.047,.057,1.69,.074,iron)
    if (s>0) metal.beam([post,1.675,wallZ-.05],[post,1.942,wallZ-.37],.034,iron)

    // Tool cases with a worn lid, folded handle and two clasps.
    const cx = x+s*1.099
    metal.cast(cx,.394,z,.838,.303,.471,s>0 ? 0x7d4d39 : 0x647365,.025)
    metal.cast(cx,.578,z,.864,.084,.481,0x89795e,.015)
    box(cx,.466,z-.25,.239,.062,.054,charcoal)
    for (const t of [-1,1]) box(cx+t*.298,.534,z-.251,.061,.118,.035,zinc)
  }

  // Peg rail, graduated spanners and a hammer above the vice.
  const board = wallZ-.119
  stone.box(x,1.556,wallZ-.06,width-.25,1.26,.108,0x806a4c,.92)
  box(x-1.026,1.655,board-.026,1.104,.057,.058,iron)
  spannerRack(kit,x,board)
  box(x-1.423,1.45,board-.081,.057,.447,.06,0xa3734b)
  box(x-1.423,1.72,board-.085,.227,.098,.091,iron)

  benchVise(metal,x-1.174,z-.06)
  testStand(kit,x+1.352,z-.111)
  for (const y of [1.507,1.942]) {
    box(x+1.136,y,wallZ-.242,1.19,.054,.443,iron)
    for (let i=0;i<3;i++) {
      const u = x+.766+i*.366
      box(u,y+.139,wallZ-.272,.312,.224,.32,i===0 ? 0x926649 : 0x657865)
      box(u,y+.132,wallZ-.438,.134,.061,.017,0xccc1a0)
    }
  }

  // Muted work light, kept separate from the route beacons.
  for (const s of [-1,1]) metal.beam([x+s*.632,2.664,z],[x+s*.632,2.462,z],.024,iron)
  box(x,2.458,z,1.665,.118,.37,iron)
  box(x,2.395,z-.056,1.411,.075,.293,0xffdc99)
  metal.quad([x-.705,2.36,z-.21],[x-.705,2.43,z-.21],[x+.705,2.43,z-.21],[x+.705,2.36,z-.21],0xffdea5)
}


// Cast frame, a ribbed housing with bolted flanges and an open bearing cover.
export function inductionMotor({metal:m,posters}:Assembly){
  const [x,z]=shed.bench
  const y=1.218
  const teal=0x45736a, lip=0x83a392, oxide=0x93492d, brass=0xd19954
  m.cast(x,1.003,z,.623,.069,.407,0x364844,.013)
  for(const dx of [-.246,.246]){
    for(const dz of [-.162,.162])drum(m,1,x+dx,1.046,z+dz,.023,.024,steel,steel,6)
    m.cast(x+dx*.7,1.062,z,.108,.103,.261,teal,.016)
  }
  m.lathe([x,y,z],[[0,-.281],[.11,-.281],[.171,-.257],[.196,-.223],[.196,-.205],
    [.173,-.195],[.173,.206],[.198,.214],[.198,.24],[.167,.295],[.062,.314],[0,.314]],teal,16)
  for(let i=0;i<16;i++){
    const a=22.5*i
    m.solid([x,y,z],'box(.383,.019,.055) | move(0,0,.191) | rot('+a+',0,0)',i%3 ? 0x638d79 : lip)
  }
  for(const s of [-1,1]){
    drum(m,0,x+s*.212,y,z,.204,.014,s===1 ? lip : oxide)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4+.2
      drum(m,0,x+s*.241,y+Math.sin(a)*.177,z+Math.cos(a)*.177,.016,.047,iron,steel,6)
    }
  }
  m.lathe([x,y,z],[[0,-.537],[.03,-.537],[.042,-.524],[.042,-.342],[.067,-.34],
    [.067,-.319],[.101,-.311],[.104,-.27],[0,-.27]],steel)
  m.box(x-.451,y+.039,z,.119,.012,.02,iron)
  m.cast(x+.043,1.442,z,.225,.107,.194,teal,.012)
  m.cast(x+.043,1.504,z,.25,.024,.217,lip,.006)
  m.solid([x-.132,1.46,z],'pipe(.047,.031,.023,segs=12) | rot(90,0,0)',brass)
  m.box(x-.132,1.419,z,.033,.055,.034,iron)
  m.cast(x+.016,1.24,z-.216,.239,.11,.019,brass,.005)
  posters.patch([x+.016,1.24,z-.228],[-.227,0,0],[0,.098,0],print.serial)
  m.lathe([x-.57,.968,z+.046],[[.076,0],[.179,0],[.179,.042],[.163,.057],[.154,.057],
    [.154,.027],[.09,.027],[.09,.063],[.076,.063]],teal,16,'0,0,0')
  m.solid([x-.57,1.024,z+.046],'pipe(.076,.047,.045,segs=12)',steel)
  for(const r of [.095,.055])m.solid([x+.521,.994,z-.141],'pipe('+r+','+(r-.012)+',.052,segs=16)',steel)
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5
    m.solid([x+.521+.069*Math.sin(a),.995,z-.141+.069*Math.cos(a)],'icosphere(.017,subdiv=0)',0xd2c6af)
  }
}
