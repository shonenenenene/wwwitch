import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { regions } from '../cabin/regions.ts'
import { machineYaw, workCover, yardProps } from '../repairYard.ts'
import { randomSequence } from '../random.ts'
import { print } from './garagePrints.ts'
import { steel, iron, dark, red, green, cream, wire, drum } from './machinery.ts'
import { notices } from './notices.ts'
import { yardShelter } from './yardShelter.ts'
import { yardBins } from './yardBins.ts'
import { practicalHousing, yardWorkLight } from './taskLights.ts'

// Старый ресивер на колёсах. Шланг висит на скобе сбоку и не попадает под ноги.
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
  b(x-.506,.751,z+.274,.05,.058,.307,iron)
  b(x-.506,.777,z+.423,.05,.096,.026,iron)
  const hose:XYZ[]=[]
  for(let i=0;i<=88;i++){
    const a=i/11*Math.PI
    hose.push([x-.506+.199*Math.cos(a),.561+.199*Math.sin(a),z+.309+.105*i/88])
  }
  hose.push([x-.228,.353,z+.38],[x+.411,.259,z+.32],[x+.728,.366,z+.261],[x+.762,.58,z+.164])
  wire(m,hose,.019,0x96492b)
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

// Настенная лампа освещает площадку и после демонтажа стола.
function workLight({metal:m,photos,lampGlass=m}:Kit){
  const [x,y,z]=yardWorkLight.at
  const wall=workCover.z+.075, boxX=x+2.26
  // Reinforced crossbar bolts into the existing angled canopy arms.
  m.box(x-.11,2.438,z,workCover.width-.061,.091,.076,iron)
  for(const s of [-1,1]){
    m.box(x+s*.55,2.414,z,.08,.048,.29,steel)
    drum(m,1,x+s*.55,2.398,z+.103,.021,.011,steel,iron)
    m.beam([x+s*.61,2.456,z],[x+s*.61,2.508,z+.17],.026,iron)
  }
  practicalHousing(m,lampGlass,yardWorkLight,1.43,.31)
  wire(m,[[x+.87,y+.16,z],[x+1.57,2.414,z],[x+1.57,2.492,wall],[boxX,2.412,wall],[boxX,1.537,wall]],.017)
  for(const h of [1.71,2.18])m.box(boxX,h,wall,.049,.043,.058,steel)
  m.box(boxX,1.428,wall,.208,.218,.153,0x3e5550)
  m.box(boxX,1.429,wall+.076,.186,.193,.026,green)
  photos.patch([boxX,1.430,wall+.091],[.152,0,0],[0,.166,0],regions.vent)
}

// Две колбы в рамке и одна на шинах — корпус и хомуты у всех одинаковые.
function cartridge(m:Kit['metal'],axis:0|1,x:number,y:number,z:number,body:number) {
  function ring(offset:number,r:number,h:number,tint:number) {
    drum(m,axis,x+(axis===0?offset:0),y+(axis===1?offset:0),z,r,h,tint)
  }
  ring(0,.098,.42,body)
  ring(-.214,.073,.052,0x89765a)
  ring(-.178,.113,.044,0x435f5b)
  ring(.147,.104,.028,0x8c7953)
  ring(.202,.113,.059,0x374940)
  ring(.242,.077,.034,iron)
  ring(.262,.055,.014,dark)
}

function filterRack({metal:m}:Kit) {
  const {x,z}=workCover
  const face=z+.186
  m.box(x,1.839,z+.064,1.036,.208,.18,0x526d69)
  m.box(x,1.868,face,1.112,.074,.098,0x92937d)
  for(const s of [-1,1]) {
    const u=x+s*.29
    cartridge(m,1,u,1.572,face,s<0 ? 0xb99c67 : 0xe4d5ad)
    m.box(u,1.568,face+.098,.102,.127,.013,0xcac0a2)
    m.box(u,1.607,face+.106,.103,.03,.008,s<0 ? 0x7d5236 : green)
    m.box(x+s*.46,1.804,z+.165,.032,.033,.061,steel)
    drum(m,1,u,1.843,face,.126,.092,0x335050,0x53746c)
  }
  // Налёт на пустом среднем патрубке; справа свисает обрезок шланга.
  drum(m,1,x,1.843,face,.126,.092,0x335050,0x53746c)
  drum(m,1,x,1.769,face,.087,.07,0x835837,dark)
  for(const h of [1.745,1.768]) drum(m,1,x,h,face,.093,.009,steel)
  wire(m,[[x-.54,1.87,face],[x-.63,1.87,face],[x-.68,1.79,face],
    [x-.68,1.24,z+.129],[x-.73,1.16,z+.017],[x-.73,1.16,z-.036]],.035,iron)
  wire(m,[[x+.54,1.87,face],[x+.67,1.87,face],[x+.75,1.662,z+.238],
    [x+.684,1.193,z+.294],[x+.49,.992,z+.328],[x+.376,.93,z+.32]],.03,0x36453e)
  m.beam([x+.401,.945,z+.32],[x+.328,.905,z+.32],.048,0x997347)
}

// Изношенный протектор, скруглённые плечи, сквозной проём вместо сплошных цилиндров.
function spareTyres(m:Kit['metal']) {
  const [x,z]=yardProps.tyres
  for(const [i,[dx,dz]] of [[.014,-.02],[-.045,.043],[.035,-.026]].entries()){
    const center=i*.228+.114
    const p=(j:number,r:number,h:number):XYZ => {
      const a=j*Math.PI/8+i*.412
      return [x+dx+Math.cos(a)*r,center+h,z+dz+Math.sin(a)*r]
    }
    for(let j=0;j<16;j++){
      const band=(r:number,h:number,R:number,H:number,c:number)=>{
        m.quad(p(j,r,h),p(j,R,H),p(j+1,R,H),p(j+1,r,h),c)
      }
      band(.223,-.114,.356,-.114,0x151b1b)
      band(.356,-.114,.402,-.07,0x232925)
      band(.402,-.07,.402,.07,j%4 ? 0x303531 : 0x363a36)
      band(.402,.07,.356,.114,0x42443b)
      band(.356,.114,.223,.114,0x333733)
      band(.223,.114,.223,-.114,0x131b1a)
      const a=p(j,.404,0),b=p(j+.17,.404,0)
      m.quad(a,b,p(j+.56,.404,-.068),p(j+.39,.404,-.068),0x171d1a)
      m.quad(b,a,p(j+.39,.404,.068),p(j+.56,.404,.068),0x171d1a)
    }
  }
  const u=x+.035,v=z-.106
  m.rotatedY(u,v,.31,()=>cartridge(m,0,u,.797,v,0x9a7348))
}

function scraps({metal:m,photos,posters}:Kit) {
  const [x,z]=yardProps.tyres
  spareTyres(m)
  const rand=randomSequence(809)
  // Бумажки и крепёж у стенда, шин и тележки.
  for(const [u,v,count] of [[16.32,-3.08,13],[x+.12,z+.62,12],[19.329,-1.47,11]]){
    for(let i=0;i<count;i++){
      const a=rand()*6.28, w=.016+rand()**3*.121
      const px=u+(rand()-.5)*1.47, pz=v+(rand()-.5)*.873
      if(i%11===1){
        const paper=i%2 ? posters : photos
        paper.patch([px,.026,pz],[.182*Math.cos(a),0,.182*Math.sin(a)],
          [.144*Math.sin(a),.024,-.144*Math.cos(a)],i%2 ? print.found : regions.calendar,0xb7af8e)
      } else {
        m.beam([px,.022,pz],[px+w*Math.cos(a),.029,pz+w*Math.sin(a)],w*.146+.006,
          [steel,red,iron,0xa7a289][i%4])
      }
    }
  }
}

export function serviceCourt(kit:Kit) {
  notices(kit)
  yardShelter(kit)
  for (const [name,draw] of [['compressor',compressor],['auger',auger]] as const) {
    const [x,z]=yardProps[name]
    kit.metal.rotatedY(x,z,machineYaw[name],()=>draw(kit))
  }
  workLight(kit)
  filterRack(kit)
  scraps(kit)
  yardBins(kit)
}
