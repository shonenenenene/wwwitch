import type { Assembly, Parts } from './parts.ts'
import { cream, dark, drum, iron, red, steel, yellow } from './parts.ts'
import { print } from '../../src/shaft/layers/garagePrints.ts'

const bright=0xc7c8b7, blue=0x395967, top=.864

// Из обрезка жести сделан прямоугольный пенал. Карандаши разной длины,
// за ними выступает короткая стальная линейка с сантиметровыми рисками.
function pencils(m:Parts,x:number,z:number){
  m.box(x,top+.004,z,.083,.008,.102,iron)
  for(const s of [-1,1]){
    m.box(x+s*.04,top+.05,z,.004,.098,.104,blue)
    m.box(x,top+.05,z+s*.05,.079,.098,.004,blue)
    m.box(x+s*.04,top+.099,z,.006,.005,.104,steel)
    m.box(x,top+.099,z+s*.05,.079,.005,.006,steel)
  }
  m.box(x+.026,top+.132,z+.012,.004,.248,.041,steel)
  for(let i=0;i<15;i++)m.box(x+.023,top+.11+i*.01,z+.025,.003,.002,i%5 ? .014 : .025,iron)
  for(const [i,tint] of [red,yellow,0x405c45,0x41658a,0xc77233].entries()){
    const u=x-(i%2)*.018,v=z+(i-2)*.018,y=top+[.157,.19,.175,.149,.207][i]
    drum(m,1,u,(top+.008+y)/2,v,.007,y-top-.008,tint,tint,6)
    m.lathe([u,y,v],[[0,0],[.007,0],[.002,.016],[0,.016]],0xe3bd84,6,'0,0,0')
    drum(m,1,u,y+.018,v,.002,.005,dark,dark,6)
  }
}

function scissors(m:Parts,x:number,z:number){
  for(const s of [-1,1]){
    const y=top+(s<0 ? .004 : .009)
    m.solid([x,top+.006,z+s*.036],'pipe(.033,.023,.012,segs=16)',0x923e29)
    m.beam([x+.025,top+.006,z+s*.034],[x+.084,y,z],.005,iron)
    // Половинки лежат одна над другой, раскрытые лезвия сходятся на винте.
    m.solid([x+.084,y,z],
      'extrude2d([(-.015,-.008),(.111,.029),(.1,.035),(-.012,.008)],-.002,.002) | rot('+(s<0 ? '180' : '0')+',0,0)',
      s<0 ? steel : bright)
  }
  drum(m,1,x+.084,top+.008,z,.012,.014,iron,steel,10)
  m.box(x+.084,top+.016,z,.014,.002,.002,dark)
}

// Малогабаритные пассатижи на столе, в отличие от больших на стене.
function benchPliers(m:Parts,x:number,z:number){
  for(const s of [-1,1]){
    const half=(shape:string,tint:number,h:number)=>m.solid([x,top+.01,z],
      'extrude2d('+shape+','+(-h)+','+h+') | rot('+(s<0 ? '180' : '0')+',0,0)',tint)
    half('[(-.047,.012),(-.02,.003),(.067,.002),(.065,.012),(.021,.023),(-.018,.017),(-.046,.029)]',steel,.008)
    half('[(-.031,.007),(-.019,.026),(-.071,.035),(-.132,.047),(-.137,.029),(-.073,.016)]',blue,.01)
    m.beam([x-.119,top+.02,z+s*.035],[x-.048,top+.02,z+s*.021],.003,0x233d44)
    for(let i=0;i<4;i++)m.box(x+.034+i*.007,top+.019,z+s*.007,.002,.002,.01,iron)
  }
  drum(m,1,x,top+.012,z,.021,.022,iron,bright,12)
  drum(m,1,x,top+.024,z,.008,.003,iron,steel)
}

export function stationery({metal:m,posters}:Assembly,u:number,v:number){
  const x=u+.133,z=v-.905
  // Плоский флакон ПВА с красным колпачком-дозатором.
  m.cast(x,top+.067,z,.064,.134,.093,0xdedbc8,.01)
  posters.patch([x-.033,top+.067,z],[0,0,.071],[0,.077,0],print.glue)
  drum(m,1,x,top+.14,z,.022,.015,cream)
  drum(m,1,x,top+.155,z,.025,.02,red,red,14)
  m.lathe([x,top+.165,z],[[0,0],[.016,0],[.006,.032],[.005,.04],[0,.04]],red,10,'0,0,0')
  pencils(m,u+.136,v-.681)
  scissors(m,u-.182,v-.58)
  benchPliers(m,u-.073,v-.829)
  // Россыпь шариков в крышке и снятые обоймы у её края.
  const a=u+.104,b=v-.49
  drum(m,1,a,top+.002,b,.054,.004,iron,0x635644,16)
  m.solid([a,top+.01,b],'pipe(.055,.051,.02,segs=16)',steel)
  for(const [dx,dz] of [[-.028,-.02],[-.008,-.029],[.014,-.028],[.03,.001],[.006,.013],[-.021,.027]]){
    m.solid([a+dx,top+.014,b+dz],'icosphere(.01,subdiv=1)',bright)
  }
  m.solid([u-.063,top+.007,v-.482],'pipe(.024,.019,.014,segs=14)',bright)
  m.solid([u-.121,top+.007,v-.46],'pipe(.015,.01,.014,segs=12)',steel)
}
