import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { regions } from '../cabin/regions.ts'
import { yardProps } from '../repairYard.ts'
import { randomSequence } from '../random.ts'
import { print } from './garagePrints.ts'
import { steel, iron, dark, wood, red, yellow, green, cream, wire, drum, paintTin } from './machinery.ts'

import { handsaw } from './wallTools.ts'
import { notices } from './notices.ts'
import { yardShelter } from './yardShelter.ts'

// Старый ресивер на колёсах. Шланг сложен у рукоятки.
function compressor({metal:m}:Kit) {
  const [x,z]=yardProps.compressor
  const b=m.box.bind(m)
  const blue=0x407688
  for(const s of [-1,1]){
    b(x+s*.491,.227,z,.094,.279,.53,iron)
    for(const t of [-1,1]){
      drum(m,2,x+s*.491,.141,z+t*.26,.141,.095,dark)
      drum(m,2,x+s*.491,.141,z+t*.309,.053,.017,steel)
    }
    drum(m,0,x+s*.722,.5,z,.271,.11,blue)
    drum(m,0,x+s*.789,.5,z,.215,.05,blue)
    drum(m,0,x+s*.802,.5,z,.131,.073,iron)
  }
  drum(m,0,x,.5,z,.29,1.411,blue)
  for(const t of [-.61,.62])drum(m,0,x+t,.5,z,.302,.042,iron)
  b(x,.503,z+.292,.395,.116,.017,cream)
  for(let i=0;i<4;i++)b(x-.139+i*.044,.501,z+.304,.029,.081,.017,red)
  b(x,.782,z,1.102,.067,.41,iron)
  drum(m,2,x-.293,.992,z,.179,.39,iron,steel)
  drum(m,2,x-.293,.992,z+.203,.143,.044,dark)
  for(let i=-2;i<=2;i++)b(x-.293,.992+i*.041,z+.227,.23,.016,.026,steel)
  for (const dx of [.091,.317]){
    drum(m,1,x+dx,1.003,z,.098,.387,iron)
    for(let i=0;i<6;i++)drum(m,1,x+dx,.963+.04*i,z,.122,.021,steel)
  }
  b(x+.219,1.211,z,.472,.077,.249,red)
  drum(m,2,x+.466,.956,z+.222,.114,.077,iron,cream)
  m.beam([x+.466,.956,z+.268],[x+.413,.996,z+.268],.012,dark)
  wire(m,[[x+.627,.702,z-.14],[x+.829,1.166,z-.15],[x+.829,1.166,z+.18],[x+.627,.702,z+.14]],.04,iron)
  for(let j=0;j<4;j++) {
    const hose:XYZ[]=[]
    for(let i=0;i<=22;i++){
      const a=i/11*Math.PI
      hose.push([x-.38+.314*Math.cos(a),.038+j*.038,z+.488+.226*Math.sin(a)])
    }
    wire(m,hose,.028,0x96492b)
  }
  wire(m,[[x-.069,.151,z+.488],[x+.378,.035,z+.566],[x+.702,.059,z+.36],[x+.763,.58,z+.191]],.029,0x96492b)
}

// Бур стоит в сварной подставке. Обе стороны витка видны между стойками.
function auger({metal:m}:Kit) {
  const [x,z]=yardProps.auger
  const b=m.box.bind(m)
  for (const s of [-1,1]){
    b(x+s*.267,.044,z,.066,.088,.69,iron)
    b(x+s*.267,.691,z-.159,.061,1.338,.065,iron)
    m.beam([x+s*.267,.076,z+.259],[x+s*.267,.52,z-.159],.038,steel)
  }
  b(x,.096,z-.146,.611,.062,.053,iron)
  b(x,1.308,z-.144,.579,.081,.075,steel)
  drum(m,1,x,.691,z,.039,1.353,steel)
  const edge=(t:number,r:number):XYZ=>[x+Math.cos(t*7*Math.PI)*r,.062+t*1.052,z+Math.sin(t*7*Math.PI)*r]
  for(let i=0;i<56;i++){
    const t=i/56,end=t+1/56
    const a=edge(t,.033),b=edge(t,.071+Math.min(.091,t*.89)),c=edge(end,.071+Math.min(.091,end*.89)),d=edge(end,.033)
    m.quad(a,b,c,d,0x62492e)
    m.quad(d,c,b,a,i%16<8 ? 0xb08245 : 0x916532)
    m.beam(b,c,.015,steel)
  }
  drum(m,1,x,1.276,z,.127,.234,iron)
  b(x,1.457,z,.377,.227,.332,0xdb752c)
  for(let i=0;i<6;i++) b(x-.129+i*.051,1.463,z+.168,.028,.131,.016,dark)
  b(x,1.623,z,.291,.122,.287,cream)
  drum(m,1,x+.068,1.7,z,.058,.056,dark)
  for(const s of [-1,1]){
    wire(m,[[x,1.383,z],[x+s*.374,1.324,z-.108],[x+s*.375,1.324,z+.244],[x+s*.156,1.39,z+.116]],.029,steel)
    b(x+s*.376,1.328,z+.081,.069,.069,.257,dark)
  }
}

function timberBench({metal:m,photos,posters}:Kit) {
  const [x,z,w]=yardProps.sawhorses
  const b=m.box.bind(m)
  for(const dx of [-.953,.953]){
    for(const t of [-1,1]) {
      m.beam([x+dx,.052,z+t*.391],[x+dx,.868,z+t*.145],.079,wood)
      b(x+dx,.277,z,.11,.099,.694,wood)
    }
    b(x+dx,.824,z,.189,.119,.884,iron)
  }
  for(let i=0;i<4;i++){
    const v=z-.337+i*.222
    b(x,.922,v,w,.087,.215,wood)
    photos.patch([x,.969,v],[w,0,0],[0,0,-.214],regions.ceiling,0xd1ae8d)
  }
  b(x,.398,z,2.14,.051,.502,wood)
  b(x,.056,z-.04,2.472,.099,.149,0x805b36)
  b(x-.454,.616,z,.777,.382,.46,0x906739)
  posters.patch([x-.454,.614,z+.234],[.62,0,0],[0,.317,0],print.carton)
  for(let i=0;i<4;i++) paintTin(m,x+.151+i*.19,.425,z+.13,i===1 ? yellow:green)
  // Свежий распил, струбцины, рулетка, угольник и рубанок.
  b(x-.299,1.007,z+.111,2.088,.074,.254,0xc89961)
  photos.patch([x-.299,1.047,z+.111],[2.074,0,0],[0,0,-.241],regions.birch)
  for (const s of [-1,1]){
    const u=x-.281+s*.887
    wire(m,[[u,1.082,z+.111],[u,1.082,z+.493],[u,.741,z+.493],[u,.741,z+.346]],.042,red)
    b(u,.811,z+.341,.037,.238,.035,steel)
    b(u,.642,z+.341,.066,.142,.062,dark)
  }
  b(x-.376,1.069,z+.133,.323,.044,.127,iron)
  b(x-.376,1.137,z+.133,.164,.119,.113,green)
  b(x-.267,1.17,z+.133,.067,.173,.089,wood)
  b(x-.493,1.134,z+.133,.068,.102,.069,wood)
  b(x+.308,1.099,z+.108,.137,.103,.08,yellow)
  b(x+.032,1.056,z+.099,.456,.013,.043,cream)
  b(x-.371,.984,z-.218,.421,.028,.048,steel)
  b(x-.579,.99,z-.245,.067,.031,.298,iron)
  for (let i=0;i<3;i++)paintTin(m,x+.934+.176*i,.97,z-.231,[red,green,yellow][i],.078)
  b(x+1.079,1.116,z+.17,.469,.293,.311,0x38584c)
  b(x+1.079,1.243,z+.17,.491,.049,.333,steel)
  b(x+1.079,1.301,z+.17,.175,.064,.071,dark)
  // За столом — ножовка, уровень и лампа с проводом.
  const a=3.925
  b(x+.211,1.657,a,2.464,.093,.132,iron)
  handsaw(m,x-.691,a+.173)
  b(x+.716,1.449,a+.069,1.049,.132,.064,yellow)
  for(const u of [.292,.716,1.143])b(x+u,1.449,a+.114,.097,.073,.028,dark)
  b(x,2.179,a+.121,1.356,.095,.34,iron)
  b(x,2.125,a+.207,1.142,.067,.139,0xffdb94)
  wire(m,[[x+.51,2.185,a],[x+1.37,2.081,a],[x+2.337,2.229,a],[x+2.419,1.498,a]],.019)
  b(x+2.421,1.406,a,.197,.211,.157,green)
  photos.patch([x+2.422,1.405,a+.082],[.149,0,0],[0,.166,0],regions.vent)
  // Завитки стружки прямо за рубанком и на соседней доске.
  for(const [dx,dy,dz] of [[-.68,1.048,.074],[-.79,1.048,.16],[-.721,.97,.318],[-.56,.97,.336]]){
    for(let i=0;i<8;i++){
      const point=(step:number,side:number):XYZ=>{
        const a=step*.922, r=.036-.0027*step
        return [x+dx+Math.cos(a)*r,dy+.031+Math.sin(a)*r,z+dz+side*.021+.003*step]
      }
      m.quad(point(i,-1),point(i+1,-1),point(i+1,1),point(i,1),i<4 ? 0xf3cb8c : 0xb98551)
    }
  }
}

function offcuts({metal:m,photos}:Kit) {
  const [x,z,w]=yardProps.timber
  const top=1.104
  photos.patch([x,top,z+.03],[w-.368,0,0],[0,0,-.616],regions.wood,0xb39373)
  // Короткие заготовки поверх стяжек и два обломка у поддона.
  function plank(dx:number,y:number,dz:number,length:number,width:number,angle:number,tint:number){
    const c=Math.cos(angle),s=Math.sin(angle)
    const corner=(a:number,b:number,h:number):XYZ=>[
      x+dx+(a*length*c-b*width*s)/2,y+h,z+dz+(a*length*s+b*width*c)/2,
    ]
    const corners=[[-1,1],[1,1],[1,-1],[-1,-1]]
    const upper=corners.map(([a,b])=>corner(a,b,.052))
    const lower=corners.map(([a,b])=>corner(a,b,0))
    photos.patchCorners(upper[0],upper[1],upper[2],upper[3],regions.ceiling,tint)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      m.quad(lower[i],lower[j],upper[j],upper[i],i%2 ? 0xc39561 : 0x855634)
    }
    if(y>top)m.quad(lower[3],lower[2],lower[1],lower[0],0x523620)
  }
  plank(-.14,top,.061,1.63,.163,-.113,0xe7be96)
  plank(.235,top,-.134,1.023,.135,.086,0xd09566)
  plank(-.25,top+.052,.035,1.302,.122,.27,0xd59e72)
  plank(-.07,top+.104,.02,.749,.171,-.439,0xffdfae)
  plank(.843,.008,.614,.553,.114,.273,0xdcb988)
  plank(.439,.008,.754,.24,.135,-.806,0xe6bc8b)

  // Забытый на досках моток изоленты и обрывок ленты.
  const u=x+.895,v=z+.047
  drum(m,1,u,top+.035,v,.113,.07,0x303d50)
  drum(m,1,u,top+.071,v,.067,.004,0xccb28f,0x382f25)
  wire(m,[[u+.077,top+.042,v+.07],[u+.12,top+.014,v+.167],[u+.204,top+.016,v+.218]],.014,0x303d50)
}

function scraps({metal:m,photos,posters}:Kit) {
  const [x,z]=yardProps.tyres
  for(let i=0;i<3;i++){
    const u=x+i*.011, v=z+.046*Math.sin(i*3.86),y=i*.228+.114
    drum(m,1,u,y,v,.403,.222,dark,0x353934)
    for (const s of [-1,1])drum(m,1,u,y+s*.056,v,.41,.023,0x151f1c)
    drum(m,1,u,y+.11,v,.226,.007,0x131b1a)
  }
  drum(m,1,x,.73,z,.188,.09,steel,iron)
  drum(m,1,x,.78,z,.083,.073,iron,dark)

  const rand=randomSequence(809)
  // Обрезки у верстака и крепёж у тележки.
  for(const [u,v,count] of [[16.32,-3.08,13],[yardProps.sawhorses[0],5.831,46],[29.085,4.959,12],[19.329,-1.47,11]]){
    for(let i=0;i<count;i++){
      const a=rand()*6.28, w=.016+rand()**3*.121
      const px=u+(rand()-.5)*1.47, pz=v+(rand()-.5)*.873
      if(i%11===1){
        const paper=i%2 ? posters : photos
        paper.patch([px,.026,pz],[.182*Math.cos(a),0,.182*Math.sin(a)],
          [.144*Math.sin(a),.024,-.144*Math.cos(a)],i%2 ? print.found : regions.calendar,0xb7af8e)
      } else {
        m.beam([px,.022,pz],[px+w*Math.cos(a),.029,pz+w*Math.sin(a)],w*.146+.006,
          u===yardProps.sawhorses[0] ? (i%2 ? 0xb07d4f : 0xe7be87) : [steel,wood,iron,0xa7a289][i%4])
      }
    }
  }
}

export function serviceCourt(kit:Kit) {
  notices(kit)
  yardShelter(kit)
  compressor(kit)
  auger(kit)
  timberBench(kit)
  offcuts(kit)
  scraps(kit)
}
