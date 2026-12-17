import type { Batch, XYZ } from '../batch'
import { yardTree } from '../repairYard.ts'
import { drum, wire } from './machinery.ts'
import { tarpPin, yardTarp } from './yardTarps.ts'

const {x,z}=yardTree
const rust=0x8e5032, iron=0x363f3b, grey=0x777869, rope=0xab9067
const left=x-1.305, right=x+1.301, rear=z-.669, front=z+.669
const roof={x:left,z,dx:1,dz:0,width:front-rear,reach:1.381,height:3.325}

// Обрезки рабицы. Уцелевшие края привязаны к раме, у разрыва проволока отогнута.
function fence(m:Batch,ax:number,az:number,bx:number,bz:number,height:number){
  const length=Math.hypot(bx-ax,bz-az), dx=(bx-ax)/length,dz=(bz-az)/length
  const p=(u:number,h:number,bend=0):XYZ=>{
    const sag=Math.sin(Math.PI*u/length)
    const bow=.034*sag*Math.sin(u*3.2+h)+bend
    return [ax+dx*u-dz*bow,h-.043*sag*h,az+dz*u+dx*bow]
  }
  for(const h of [.134,height]){
    for(let i=0;i<6;i++)m.beam(p(length*i/6,h),p(length*(i+1)/6,h),.025,i===1 ? rust : iron)
  }
  const n=Math.round(length/.089),rows=9
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
    const up=(i+j)%2
    const a=length*i/n,b=length*(i+1)/n
    const v=(height-.134)/rows
    const torn=i===4 && j>=6
    if(torn && j===7)continue
    m.beam(p(a,.134+v*(j+up)),p(b,.134+v*(j+1-up),torn ? .065 : 0),.006,
      (i*3+j)%7<2 ? 0x9d5838 : up ? grey : 0x535852)
  }
  for(const u of [0,length]){
    for(const h of [.19,height-.08])m.box(...p(u,h),.093,.025,.089,rust)
  }
}

export function treeShelter(m:Batch,cloth=m){
  const b=m.box.bind(m)
  // Одна сторона держится на сварной стойке, другая на обрезке составной трубы.
  const backHeight=roof.height-.061
  for(const [u,v,h] of [[left,rear,backHeight],[right,rear,backHeight-.097],[left,front,1.02]]){
    b(u,.042,v,.196,.084,.168,iron)
    b(u,.164,v,.126,.217,.117,0x62584a)
    for(const s of [-1,1]) b(u+s*.077,.101,v,.029,.035,.063,grey)
    if(u===right){
      drum(m,1,u,h*.5,v,.057,h,0x656d66)
      for(const y of [.35,1.73,1.846,h-.189]) drum(m,1,u,y,v,.078,.057,y>1.8 ? iron : rust)
      b(u,1.787,v+.059,.071,.172,.022,0xd3a24e)
    }else{
      b(u,h*.5,v,.077,h,.077,0x544d42)
      for(const y of [.104,.349,.829,h-.115]){
        b(u-.002,y,v,.104,.051,.092,rust)
        b(u,y,v+.052,.033,.026,.014,grey)
      }
    }
  }
  fence(m,left,front,left,rear,.924)
  fence(m,left,rear,right,rear,.914)
  b(x-.32,.45,rear,.036,.86,.036,rust)
  m.beam([left,.7,rear],[left,.19,rear+.453],.024,iron)
  // Салазки позволяют протянуть полотно от края стойки до правой трубы.
  for(const [u,h] of [[left,backHeight],[right,backHeight-.097]]){
    b(u,h,z,.064,.057,1.384,iron)
    m.beam([u,h-.473,rear],[u,h,rear+.57],.023,grey)
    m.beam([u,h-.207,rear],[u,h,rear+.689],.018,rust)
    b(u,h-.037,front,.077,.102,.069,rust)
  }
  for(const v of [front,rear]){
    m.beam([left,backHeight,v],[right,backHeight-.097,v],.024,grey)
    for(const u of [left+.13,left+.21,left+.29,x+.097]){
      b(u,backHeight-(u-left)*.036,v,.032,.096,.073,iron)
    }
  }
  // Непромокаемая ткань с двойной подгибкой, швами и заплатой.
  const selvedge=yardTarp(cloth,roof,3)
  const handle=tarpPin(roof,3,-1,1)
  m.beam(handle,tarpPin(roof,3,1,1),.029,iron)
  // Свободная часть свёрнута на перекладине, прихвачена стропами.
  rolledTarp(m,selvedge)
  tarpDrive(m)
  tiedCurtain(cloth)
  shadeRoll(m,cloth,1)
  shadeRoll(m,cloth,-1)
}

// Каретки движутся по двум верхним пазам. Свободный край заводится в правый приёмник,
// трос идёт через переднюю и заднюю серьги к ручному натяжителю на стойке.
function tarpDrive(m:Batch){
  const u=x+.074, stop=x+1.236, vz=z+.651, rz=z-.651, railY=3.176
  const channel=0x5c6358, rubbed=0x7d8170, dark=0x292f2b
  m.box(stop+.036,3.214,z,.052,.086,1.295,channel)
  for(const s of [-1,1]) {
    const v=z+s*.642, guideY=railY+s*.016
    m.box((u+stop)*.5,guideY,v,stop-u,.042,.08,channel)
    m.box((u+stop)*.5,guideY+.036,v+s*.026,stop-u,.027,.02,rubbed)
    m.box((u+stop)*.5,guideY+.030,v-s*.021,stop-u,.016,.018,dark)
    m.box(stop,guideY+.029,v,.062,.083,.103,rust)
    m.box(u+.035,guideY+.065,v,.185,.052,.105,0x535751)
    for(const a of [-.018,.085]){
      drum(m,2,u+a,guideY+.057,v+s*.051,.023,.024,0x8e8d78,channel)
    }
  }
  for(const v of [vz,rz]){
    const c=v<z ? 3.176 : 3.204
    m.box(stop, c-.017,v,.088,.041,.086,iron)
    drum(m,2,stop,c+.031,v,.041,.025,channel,dark)
    drum(m,2,stop,c+.031,v,.018,.052,rubbed,iron)
  }
  const hubX=right-.012, hubY=1.96, hubZ=z-.695
  m.box(right,hubY,z-.665,.163,.189,.067,dark)
  drum(m,2,hubX,hubY,hubZ,.098,.032,0x504434,iron)
  drum(m,2,hubX,hubY,hubZ-.026,.078,.034,0x6a614f,rust)
  drum(m,2,hubX,hubY,hubZ-.052,.094,.018,channel,dark)
  for(const side of [-1,1]){
    drum(m,2,hubX,hubY,hubZ-.020+side*.009,.08,.008,rope)
  }
  m.beam([hubX,hubY,hubZ-.066],[hubX+.061,hubY-.073,hubZ-.049],.012,rust)
  drum(m,0,hubX+.078,hubY-.073,hubZ-.049,.021,.047,0x443c32)
  wire(m,[[u+.021,3.223,vz],[stop,3.237,vz],[stop+.021,3.216,vz-.035],
    [stop+.021,3.21,rz+.042],[stop,3.221,rz],[hubX+.069,3.169,hubZ],
    [hubX+.074,hubY+.073,hubZ]],.007,rope)
}

// На торце видна спираль намотки. Мягкие складки сужаются под кожаными ремнями.
function rolledTarp(m:Batch,edge:XYZ[]){
  const u=x+.048, h=3.365, length=.617, r=.14
  const rim=(angle:number,v:number,radius:number):XYZ=>[
    u+Math.cos(angle)*radius,h+Math.sin(angle)*radius+.028*v,z+v,
  ]
  // Подворачиваем край полотна под последний виток по всей длине перекладины.
  const tuck=(p:XYZ)=>rim(-1.75,p[2]-z,r-.016)
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1],b=edge[i]
    m.quad(a,b,tuck(b),tuck(a),0x6a705e)
    m.quad(a,tuck(a),tuck(b),b,0x535643)
  }
  const sections=[-.617,-.534,-.452,-.406,-.322,-.07,.165,.288,.367,.419,.51,.617]
  const ring=(j:number,k:number)=>{
    const a=j*Math.PI/9,v=sections[k]
    const tight=k===2 || k===3 || k===8 || k===9
    return rim(a,v,r+(tight ? -.009 : .004*Math.cos(5*a+v*8)+.005*Math.sin(7*a-v*4)))
  }
  for(let j=0;j<18;j++){
    const light=Math.round(20*Math.sin((j+.5)*Math.PI/9))*0x010101
    for(let k=0;k<sections.length-1;k++){
      const belt=k===2 || k===8
      const color=belt ? 0x70472e : (k===0 || k===10) ? 0x636448 : j===13 ? 0x50533d : 0x838367
      m.quad(ring(j,k),ring(j+1,k),ring(j+1,k+1),ring(j,k+1),color+light)
    }
    for(const k of [0,sections.length-1]){
      const mid=rim(0,sections[k],0)
      const [a,b]=k===0 ? [j+1,j] : [j,j+1]
      m.planarTriangle(mid,ring(a,k),ring(b,k),0xb7ab86,1)
    }
  }
  for(const s of [-1,1]){
    const v=s*(length+.002)
    const spiral=(i:number)=>rim(i*Math.PI/5,v,.025+.002816*i)
    for(let i=0;i<40;i++)m.beam(spiral(i),spiral(i+1),.005,0x514f3e)
    m.beam(rim(0,v,0),[x+.076,3.244+s*.022,z+s*.669],.019,iron)
    drum(m,2,u,h+.028*v,z+v+s*.029,.032,.069,rust,iron)
  }
  for(const v of [-.429,.393]){
    m.box(u+.118,h-.048+.028*v,z+v,.029,.081,.071,0xa8a591)
    m.box(u+.136,h-.048+.028*v,z+v,.01,.043,.045,0x452e22)
    m.beam([u+.132,h-.071,z+v],[u+.104,h-.203,z+v+.018],.022,0x684732)
  }
  m.beam([u+.061,h-.128,z-length],[u+.061,h-.102,z+length],.012,0x51513c)
}

// Две поперечные шторы. Спереди ремни затянуты, сзади виден край опущенного полотна.
function shadeRoll(m:Batch,cloth:Batch,face:-1|1){
  const center=z+.653*face, r=.092, count=16
  const ends=[-1.228,1.228] as const
  const strips=[ends[0],-1.13,-.942,-.648,-.597,-.305,.136,.452,.627,.681,.955,1.13,ends[1]]
  const height=(u:number)=>3.08-u*.037+.004*Math.cos(u*5+face)
  const point=(u:number,a:number,rr:number):XYZ=>[x+u,height(u)+rr*Math.cos(a),center+rr*Math.sin(a)]
  const ring=(j:number,k:number)=>{
    const u=strips[k], a=2*Math.PI*j/count
    const cinch=face===1 && [3,4,8,9].includes(k)
    return point(u,a,r+(cinch ? -.006 : .005*Math.cos(4*a+u*3)+.004*Math.sin(7*a-u*5)))
  }
  for(let j=0;j<count;j++){
    const lighting=Math.round(17*Math.cos(2*Math.PI*(j+.5)/count))*0x010101
    for(let k=0;k<strips.length-1;k++){
      const belt=face===1 && (k===3 || k===8)
      const tint=belt ? 0x684d38 : (j===3||j===4||k===0||k===11) ? 0x6a654c : 0x7d7a5a
      m.quad(ring(j,k),ring(j+1,k),ring(j+1,k+1),ring(j,k+1),tint+lighting)
    }
    const last=strips.length-1
    m.planarTriangle(point(ends[0],0,0),ring(j+1,0),ring(j,0),0x9b9471,1)
    m.planarTriangle(point(ends[1],0,0),ring(j,last),ring(j+1,last),0xa39a79,1)
  }
  for(const s of [-1,1]){
    const end=s*1.231
    const spiral=(i:number)=>point(end,i*Math.PI/6,.014+.00186*i)
    for(let i=0;i<39;i++)m.beam(spiral(i),spiral(i+1),.0035,0x53523d)
    const wheel=point(end,0,0), pivot=x+s*1.262
    drum(m,0,pivot,wheel[1],center,.025,.072,rust,iron)
    m.beam([pivot,wheel[1],center],[pivot,height(end)+.174,z+.669*face],.021,iron)
  }
  for(const u of [-.622,.654])if(face===1){
    const knot=point(u,1.8,r)
    m.box(...knot,.038,.049,.021,0x9b9781)
    m.beam(knot,[knot[0]+.019,knot[1]-.053,knot[2]-.006],.011,0x695035)
  }
  if(face===1)return

  // Направляющие держат поперечину со шторой; защёлки ловят её на нижней раме.
  for(const s of [-1,1]){
    const u=s*1.193, v=center-.06
    m.beam([x+u,height(u)-.06,v],[x+u,.936,v],.005,0x9b997d)
    m.box(x+u,.937,v,.058,.049,.043,rust)
    m.beam([x+u,.96,v],[x+u,.962,rear+.049],.014,iron)
    const y=height(u)-.409
    m.box(x+u,y,v,.062,.038,.049,grey)
    m.box(x+u,y-.022,v,.071,.016,.056,0x93917c)
  }

  // Отпущена только шестая часть: ткань свисает от касательной заднего рулона.
  const cols=18, rows=5, drop=(3.03-.91)/6
  const tail=(i:number,j:number):XYZ=>{
    const u=(2*i/cols-1)*1.193, t=j/rows
    const p=point(u,-2.14,r+.002)
    const wave=Math.sin(u*19+.6*t)+.43*Math.sin(u*44-t)
    return [p[0]-t*u*.018,p[1]-t*(drop+.013*Math.cos(4*u)),
      p[2]+t*(.014+.008*wave+.004*Math.sin(t*5+u))]
  }
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const a=tail(i,j),b=tail(i+1,j),c=tail(i+1,j+1),d=tail(i,j+1)
    const shade=Math.round((a[2]-b[2])*460)*0x010101
    cloth.quad(a,b,c,d,0x797456+shade)
    cloth.quad(d,c,b,a,0x68694f+shade)
    if(i===0 || i===9)cloth.beam(a,d,.006,0x4d4836)
    if(i===cols-1)cloth.beam(b,c,.006,0x4d4836)
    if(j===rows-1)cloth.beam(d,c,.012,0x57534a)
  }
}

// Боковой край приподнят у входа и подобран шнуром. Складки расходятся от узла.
function tiedCurtain(m:Batch){
  const cols=18,rows=12
  const p=(i:number,j:number):XYZ=>{
    const t=i/cols,v=j/rows
    const fold=Math.sin(25*t+1.1*v)+.45*Math.sin(43*t-v*3)
    const drop=v*(1.988-1.356*t**2.21)
    const gather=.22*Math.sin(v*Math.PI/2)*t
    return [left+.058-.095*v+fold*(.008+.041*v),3.29-drop-.034*Math.sin(6.28*t)-v*.021*fold,
      rear+.077+1.178*t-gather+.027*v*fold]
  }
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1)
    const shade=Math.round((a[0]-b[0])*226)*0x010101
    const patch=i>=3 && i<=6 && j>=7 && j<10
    m.quad(a,b,c,d,(patch ? 0x857754 : 0x60654f)+shade)
    m.quad(d,c,b,a,(patch ? 0x938569 : 0x787858)+shade)
    if(i===0 || i===10 || (patch&&i===3))m.beam(a,d,.009,0x443d33)
    if(i===cols-1)m.beam(b,c,.015,0x484739)
    if(j===rows-1 || j===0 || (patch&&j===7))m.beam(c,d,.011,0x4d483b)
  }
  for(let j=0;j<=rows;j+=4){
    const knot=p(0,j)
    m.beam(knot,[left,knot[1]+.029,rear],.011,rope)
    m.box(left,knot[1],rear,.111,.058,.099,0x665342)
  }
  const corner=p(cols,rows)
  const pin:XYZ=[left,3.221,front]
  wire(m,[corner,pin,[left+.041,3.211,front],[left+.046,2.781,front-.022]],.011,rope)
  m.box(...corner,.075,.05,.083,rope)
}
