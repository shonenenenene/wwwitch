import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'
import { wasteBins, yardProps } from '../repairYard.ts'
import { print } from './garagePrints.ts'
import { dark, drum, iron, steel } from './machinery.ts'

// Литой корпус сужается книзу. У крышки и горловины отдельные фаски.
function wheelieBin({metal:m,posters}:Kit,x:number,z:number,faded:boolean){
  const front=faded ? 0x386889 : 0x285979, edge=faded ? 0x5686a1 : 0x457993
  const side=0x204664, ink=0x142e41, rubber=0x222829
  function rim(y:number,w:number,d:number):XYZ[] {
    const a=w-.038,b=d-.038
    return [[-a,d],[a,d],[w,b],[w,-b],[a,-d],[-a,-d],[-w,-b],[-w,b]]
      .map(([u,v])=>[x+u,y,z+v])
  }
  function band(lo:XYZ[],hi:XYZ[],face:number,light:number,shade:number,start=0){
    for(let i=start;i<8;i++){
      const j=(i+1)%8
      m.quad(lo[i],lo[j],hi[j],hi[i],i===0 ? face : i>=6 ? light : shade)
    }
  }
  const base=rim(.05,.236,.227), shoulder=rim(.985,.306,.306)
  const lip=rim(1.014,.334,.336), seam=rim(1.055,.334,.336)
  const lid=rim(1.07,.331,.334), top=rim(1.115,.298,.29)
  band(base,shoulder,front,edge,side,1)
  band(shoulder,lip,ink,side,ink)
  band(lip,seam,front,edge,side)
  band(seam,lid,dark,ink,dark)
  band(lid,top,edge,edge,front)
  for(const [a,b,c,d] of [[0,1,4,5],[1,2,3,4],[5,6,7,0]]){
    m.quad(top[a],top[b],top[c],top[d],front)
    m.quad(base[d],base[c],base[b],base[a],ink)
  }

  // Печать — часть наклонной стенки. За ней нет второго полигона даже на дальней дистанции.
  function face(dx:number,y:number):XYZ {
    const k=(y-base[0][1])/(shoulder[0][1]-base[0][1])
    return [x+dx,y,base[0][2]+k*(shoulder[0][2]-base[0][2])]
  }
  const bl=face(-.174,.66),br=face(.174,.66),tr=face(.174,.818),tl=face(-.174,.818)
  m.quad(base[0],base[1],br,bl,front)
  m.quad(base[1],shoulder[1],tr,br,front)
  m.quad(shoulder[1],shoulder[0],tl,tr,front)
  m.quad(shoulder[0],base[0],bl,tl,front)
  posters.patchCorners(bl,br,tr,tl,faded ? print.wasteBin : print.metalBin,0xffffff)

  // Две опоры, прорезиненные колёса на одной оси, скобы и ручка у петли.
  m.box(x,.107,z-.25,.56,.035,.036,iron)
  m.box(x,1.063,z-.355,.566,.035,.047,side)
  m.box(x,1.064,z+.347,.217,.04,.059,front)
  for(const sign of [-1,1]){
    const u=x+sign*.28
    drum(m,0,u,.105,z-.25,.105,.077,rubber,iron)
    drum(m,0,u+sign*.041,.105,z-.25,.048,.014,ink,steel)
    m.box(x+sign*.184,.025,z+.18,.086,.05,.065,side)
    m.box(x+sign*.236,1.029,z-.327,.062,.103,.094,front)
    m.box(x+sign*.143,1.119,z,.031,.02,.518,front)
    m.beam(face(sign*.172,.14),face(sign*.214,.981),.016,edge)
  }
}

export function broom(m:Batch,x:number,z:number){
  // Потёртая трубка, прорезиненный хват и петля для подвеса.
  const pole=(y:number):XYZ=>[x-.118+.08*y,y,z-.026-.199*y]
  m.beam(pole(.207),pole(1.303),.018,steel)
  m.beam(pole(1.128),pole(1.308),.024,0x964a2c)
  for(const y of [1.124,1.286])m.beam(pole(y),pole(y+.018),.027,iron)
  const [u,,v]=pole(1.304)
  for(const s of [-1,1])m.beam([u,1.3,v],[u+s*.022,1.355,v-.011],.008,dark)
  m.beam([u-.023,1.355,v-.011],[u+.023,1.355,v-.011],.008,dark)

  // Веер из двух рядов пучков. Щетина стянута проволокой под жестяной втулкой.
  const [a,,b]=pole(.222)
  const fibre=[0x936639,0xaf8142,0xd1a357,0xbd904c]
  for(let i=-6;i<=6;i++){
    const px=x-.106+i*.02
    for(const s of [-1,1]){
      const y=.006+.003*((i+7)%3)
      m.beam([px,y,z-.037+s*.018],[a+i*.005,.231,b+s*.009],.016,
        s<0 ? 0x795335 : fibre[(i+6)%4])
    }
    m.beam([px+.006,.008,z-.009+.005*(i%2)],[a+i*.006,.19,b+.014],.005,fibre[(i+7)%4])
  }
  for(const y of [.135,.151,.201]){
    const [cx,,cz]=pole(y)
    m.box(cx,y,cz,.285-y*.94,.012,.073,0x744431)
  }
  m.beam(pole(.219),pole(.294),.041,iron)
  m.beam(pole(.264),pole(.28),.043,steel)
  // Tangled synthetic filaments, two turns of salvaged copper and a chipped handle grip.
  for(let i=0;i<17;i++){
    const sx=(i-8)*.017, y=.12+((i*13)%7)*.006
    const base:XYZ=[x-.106+sx,.006+((i*7)%4)*.004,z+.008+.009*Math.sin(i*3)]
    const bend:XYZ=[a+sx*.76,y,b+.032+.006*Math.cos(i)]
    m.beam(base,bend,.004, fibre[i%4])
    m.beam(bend,[a+sx*.32,.224,b+.014],.0035,fibre[(i+2)%4])
  }
  for(const height of [.148,.19]){
    const [cx,cy,cz]=pole(height),w=.141-height*.45
    const loop:XYZ[]=[[cx-w,cy,cz-.032],[cx+w,cy+.006,cz-.03],[cx+w,cy+.009,cz+.035],
      [cx-w,cy+.004,cz+.035],[cx-w,cy,cz-.032]]
    for(let i=1;i<loop.length;i++)m.beam(loop[i-1],loop[i],.004,0xa77b49)
  }
  for(const y of [.64,.666,.688,.714,.738])m.beam(pole(y),pole(y+.012),.023,0x596168)
  for(const y of [1.177,1.215,1.251])m.beam(pole(y),pole(y+.008),.025,0x6c4838)
}

function dustpan(m:Batch,x:number,z:number){
  const u=x+.055,v=z+.145,paint=0xab5c39,shade=0x793f2c
  m.rotatedY(u,v,-.115,()=>{
    // Штампованный лоток с валиком по бокам и тонкой скошенной кромкой у пола.
    m.box(u,.012,v,.35,.022,.27,paint)
    m.box(u,.067,v-.133,.352,.131,.015,shade)
    m.quad([u-.177,.003,v+.164],[u+.177,.003,v+.164],
      [u+.177,.023,v+.135],[u-.177,.023,v+.135],steel)
    m.beam([u-.178,.134,v-.132],[u+.178,.134,v-.132],.009,paint)
    for(const s of [-1,1]){
      const a=u+s*.172
      const l:XYZ=[a,.018,v-.135],r:XYZ=[a,.018,v+.133],t:XYZ=[a,.134,v-.133]
      m.planarTriangle(l,t,r,shade,1)
      m.planarTriangle(r,t,l,paint,1)
      m.beam(t,r,.009,paint)
      m.beam([u+s*.064,.021,v-.108],[u+s*.064,.021,v+.069],.009,shade)
    }
    // Пятка, шарнир с заклёпками и длинная стойка с открытой D-рукоятью.
    const pole=(y:number):XYZ=>[u+.032*y,y,v-.132-.136*y]
    m.box(u,.094,v-.135,.089,.073,.06,iron)
    drum(m,2,u,.097,v-.098,.019,.02,steel)
    m.beam(pole(.095),pole(.934),.019,steel)
    for(const y of [.13,.88])m.beam(pole(y),pole(y+.065),.028,shade)
    const [hx,,hz]=pole(1.045)
    for(const s of [-1,1])m.beam(pole(.931),[hx+s*.07,1.045,hz],.015,paint)
    drum(m,0,hx,1.045,hz,.018,.156,iron,paint)
  })
}

export function yardBins(kit:Kit){
  for(const [i,[x,z,,,yaw]] of wasteBins.entries()){
    kit.metal.rotatedY(x,z,yaw,()=>kit.posters.rotatedY(x,z,yaw,()=>wheelieBin(kit,x,z,i===1)))
  }
  const [x,z]=yardProps.sweeper
  // The removable brush is mounted by yardLitter; only the dustpan is fixed.
  dustpan(kit.metal,x,z)
}
