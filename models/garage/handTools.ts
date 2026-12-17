import type { Assembly, Parts } from './parts.ts'
import { dark, drum, iron, red, steel, wire } from './parts.ts'
import { print } from '../../src/shaft/layers/garagePrints.ts'

const bright=0xc6c7b9, brass=0xb48b54, blue=0x516960

// Верхний ящик выдвинут на 20 см; мелочь лежит в семи съёмных лотках.
export function fasteners(m:Parts,x:number,y:number,z:number,depth:number) {
  const box=m.box.bind(m)
  const span=depth-.181, pitch=span/7, floor=y-.042
  box(x-.012,y,z,.024,.126,depth-.15,dark)
  box(x-.109,floor-.009,z,.209,.018,depth-.15,iron)
  for(const s of [-1,1])box(x-.109,y,z+s*span*.5,.204,.116,.016,red)
  for(let i=0;i<7;i++){
    const v=z+(i-3)*pitch
    const base=i%2 ? 0x857149 : 0x5c6e69
    box(x-.113,floor+.003,v,.173,.006,pitch-.009,base)
    if(i>0)box(x-.113,floor+.041,v-pitch/2,.173,.082,.008,0xa49472)
    box(x-.041,floor+.018,v,.026,.024,pitch-.013,base)
    if(i===2 || i===5){
      // Шайбы и гайки с настоящим сквозным отверстием, две вполнахлёст.
      for(let j=0;j<6;j++){
        const u=x-.091-(j%2)*.066+.006*Math.sin(j)
        const q=v+(Math.floor(j/2)-1)*.056+.004*Math.cos(j)
        const nut=i===5, h=nut ? .026 : .008
        m.solid([u,floor+.006+h/2,q],nut?'pipe(.025,.011,.026,segs=6)':'pipe(.026,.014,.008,segs=10)',j%3 ? bright : steel)
        if(j===3 || j===4)m.solid([u+.009,floor+.006+h+.004,q-.005],'pipe(.024,.012,.008,segs=8)',brass)
      }
    } else if(i===4) {
      // Два торцевых ключа и лежащий между ними удлинитель.
      for(const s of [-1,1]){
        const v0=v+s*.059
        m.solid([x-.119,floor+.041,v0],'pipe(.033,.023,.07,segs=10)',steel)
        m.solid([x-.119,floor+.067,v0],'pipe(.035,.021,.023,segs=6)',bright)
      }
      m.beam([x-.175,floor+.019,v],[x-.059,floor+.019,v+.009],.013,steel)
      box(x-.065,floor+.021,v+.009,.024,.03,.033,bright)
    } else {
      const nail=i===0 || i===6
      for(let j=0;j<(nail?8:5);j++){
        const h=floor+(nail ? .015 : .024), tint=i===1 ? brass : bright
        const v0=v+(j-(nail?3.5:2))*(nail ? .021 : .036)
        const u=x-.116+.012*Math.sin(2.1*j+i), len=nail ? .12 : .082
        const side=j%2 ? -1 : 1
        const angle=.13*Math.sin(i+j*3.71)
        const head=u+len*.5*side, tip=u-len*.5*side
        m.beam([head,h,v0],[tip,h,v0+len*angle],nail ? .005 : .009,tint)
        drum(m,0,head,h,v0,nail ? .009 : .016,nail ? .005 : .017,steel,tint,6)
        if(!nail)drum(m,0,tip+.007*side,h,v0+len*angle,.011,.01,iron,steel,6)
      }
    }
  }
}

// Пассатижи с двумя отдельными щеками, насечкой и шарниром на штифте.
export function pliers(m:Parts,x:number,z:number) {
  const y=1.909
  for(const s of [-1,1]){
    const p=(shape:number[][])=>shape.map(([dx,dy])=>[dx*s,dy])
    m.plate(x,y,z,.029,steel,p([[.012,-.068],[.002,-.027],[.002,.026],[.014,.042],
      [.012,.062],[.002,.071],[.003,.121],[.022,.119],[.039,.064],[.04,.025],[.028,-.02],[.036,-.064]]))
    m.plate(x,y,z-.002,.038,red,p([[.009,-.045],[.046,-.036],[.05,-.055],[.038,-.064],
      [.048,-.116],[.066,-.165],[.081,-.194],[.07,-.207],[.051,-.206],[.029,-.158],
      [.019,-.115],[.014,-.068]]))
    m.beam([x+s*.031,y-.08,z-.021],[x+s*.045,y-.155,z-.021],.004,0x8b3525)
    for(let i=0;i<5;i++)m.box(x+s*.01,y+.078+i*.009,z-.015,.017,.002,.003,iron)
  }
  drum(m,2,x,y,z,.036,.038,0x87938c,bright,14)
  drum(m,2,x,y,z-.02,.018,.009,iron,steel,10)
  drum(m,2,x,y,z-.026,.006,.003,dark,iron,6)
}

// Основание и поворотная плита не двигаются вместе с подвижной губкой.
export function benchVise(m:Parts,x:number,z:number) {
  const box=m.box.bind(m)
  drum(m,1,x,.969,z,.184,.033,iron,blue,18)
  drum(m,1,x,.991,z,.158,.016,dark,steel,18)
  drum(m,1,x,1.008,z,.151,.031,blue,0x72877b,16)
  for(const s of [-1,1])for(const q of [-1,1]){
    const u=x+s*.122,v=z+q*.113
    drum(m,1,u,.97,v,.044,.035,blue)
    drum(m,1,u,.989,v,.027,.006,steel)
    drum(m,1,u,1.001,v,.019,.02,iron,bright,6)
  }
  // Неподвижная отливка с наковальней и стальная направляющая.
  m.plate(x,1.016,z,.181,blue,[[-.128,-.002],[.117,-.002],[.17,.052],[.258,.069],
    [.258,.106],[.172,.106],[.163,.169],[.059,.169],[.031,.106],[-.099,.099]])
  m.cast(x+.213,1.129,z,.11,.02,.169,steel,.006)
  m.cast(x-.09,1.071,z,.271,.075,.103,steel,.005)
  m.plate(x,1.017,z,.138,blue,[[-.223,.012],[-.112,.004],[-.066,.093],[-.053,.168],
    [-.162,.168],[-.197,.101],[-.223,.089]])
  for(const s of [-1,1]){
    const u=x+s*.106
    m.cast(u,1.169,z,.105,.065,.247,0x657d73,.012)
    m.cast(u,1.207,z,.102,.016,.249,steel,.005)
    // Сменные закалённые накладки на внутренних сторонах.
    box(x+s*.047,1.193,z,.016,.05,.255,bright)
    for(let j=0;j<12;j++)box(x+s*.038,1.194,z-.11+j*.02,.003,.038,.003,iron)
    for(const dv of [-.082,.082])drum(m,0,x+s*.038,1.193,z+dv,.007,.004,iron,dark,6)
    box(u,1.165,z-.126,.062,.025,.006,blue)
    for(const dx of [-.034,.034])drum(m,2,u+dx,1.167,z-.126,.006,.005,iron,bright,6)
  }
  // Винт, опорная шайба, вороток с утолщёнными концами, боковой стопор поворота.
  m.lathe([x,1.075,z],[[0,-.335],[.039,-.335],[.049,-.324],[.049,-.276],[.038,-.263],
    [.025,-.263],[.025,-.207],[0,-.207]],steel)
  drum(m,0,x-.226,1.075,z,.049,.015,iron,bright)
  for(let i=0;i<4;i++)drum(m,0,x-.238-i*.007,1.075,z,.028,.003,iron)
  m.beam([x-.304,.994,z-.125],[x-.304,1.177,z+.158],.011,bright)
  for(const [dy,dz] of [[.994,-.125],[1.177,.158]])m.solid([x-.304,dy,z+dz],'icosphere(.021,subdiv=0)',steel)
  drum(m,1,x-.044,1.018,z-.135,.022,.045,iron,steel,6)
  wire(m,[[x-.044,1.036,z-.135],[x-.079,1.064,z-.15],[x-.163,1.064,z-.173]],.009,bright)
}

// Номер отштампован рядом с головкой на тёмном углублении рукоятки.
export function wrenchStamp({posters}:Assembly,i:number,u:number,end:number,v:number,k:number){
  posters.patch([u,end+.073,v-.011],[-.031*k,0,0],[0,.023*k,0],
    [print.wrench14,print.wrench17,print.wrench19,print.wrench22][i])
}
