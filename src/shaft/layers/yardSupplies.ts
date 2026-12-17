import type { Batch, XYZ } from '../batch.ts'
import { yardProps } from '../repairYard.ts'
import { randomSequence } from '../random.ts'
import { drum, wire } from './machinery.ts'

const iron=0x343b37, zinc=0x8b8b7b, rust=0x795b43, dark=0x2d3936

export function salvagedCase(m:Batch) {
  const [x,z,w,d]=yardProps.boxes, b=m.box.bind(m)
  // Контейнер из обрезанных окрашенных панелей, оставшихся после ремонта шахты.
  b(x,.264,z,w-.051,.454,d-.064,0x535f55)
  b(x,.087,z,w-.008,.059,d-.018,iron)
  b(x,.497,z,w,.054,d,0x667065)
  for(const s of [-1,1]){
    for(const k of [-1,1]){
      b(x+s*(w*.5-.027),.259,z+k*(d*.5-.027),.047,.438,.046,0x434d45)
      b(x+s*.296,.033,z+k*.224,.17,.066,.132,dark)
    }
    const v=z+s*(d*.5-.024)
    b(x,.222,v,w-.146,.022,.031,0x586255)
    for(let i=0;i<9;i++){
      const u=x-.326+i*.081
      b(u,.245,v,.023,.278,.029,i%3 ? 0x54625a : 0x778477)
      if(i%2===0)b(u,.353,v+s*.017,.011,.014,.006,rust)
    }
    for(const j of [-1,1]){
      const u=x+j*.26
      b(u,.435,v,.085,.097,.04,iron)
      b(u,.413,v+s*.019,.029,.048,.008,zinc)
    }
    const u=x+s*(w*.5-.026)
    b(u,.329,z,.042,.092,.146,dark)
    wire(m,[[u,.356,z-.059],[u+s*.014,.316,z-.041],[u+s*.014,.316,z+.041],[u,.356,z+.059]],.008,zinc)
  }
  for(const s of [-1,1]){
    b(x+s*.396,.518,z,.065,.016,d-.025,0x545e52)
    for(let k=0;k<8;k++)b(x+s*.394,.527,z-.277+k*.077,.026,.002,.033,k%3 ? 0x818478 : 0xb09960)
  }
  // Небольшие сколы не мешают лежащим на крышке инструментам.
  const rand=randomSequence(489)
  for(let i=0;i<34;i++){
    const u=x+(rand()-.5)*.8, v=z+(rand()-.5)*.6
    m.planarTriangle([u,.5242,v],[u-.008,.5242,v+.017],[u+.015,.5242,v+.018+rand()*.035],i%4 ? 0x5c6559 : 0x8a8773,1)
  }
  b(x+.064,.3,z-.345,.185,.092,.013,dark)
  b(x+.062,.3,z-.352,.163,.071,.003,0x9d987e)
  for(const [u,ww] of [[-.058,.034],[-.018,.034],[.019,.03],[.058,.031]]){
    b(x+.062+u,.284,z-.355,ww,.008,.003,rust)
    b(x+.062+u,.301,z-.355,ww*.72,.006,.003,0x666a58)
  }
}

export function serviceBarrel(m:Batch) {
  const [x,z]=yardProps.barrel
  const p=(a:number,y:number,r:number):XYZ=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r]
  const profile=[[.014,.350],[.031,.382],[.067,.375],[.143,.357],[.193,.377],
    [.226,.36],[.453,.363],[.495,.379],[.537,.363],[.769,.361],[.807,.378],
    [.847,.359],[1.019,.367],[1.05,.381],[1.068,.370]] as const
  const random=randomSequence(641)
  for(let i=0;i<24;i++){
    const a=2*Math.PI*i/24,b=2*Math.PI*(i+1)/24
    const light=Math.floor(13*(.5+.5*Math.sin(a+.5))+(random()-.5)*6)
    for(let k=1;k<profile.length;k++){
      const [y0,r0]=profile[k-1], [y1,r1]=profile[k]
      const tint=(k===1||k===14 ? 0x464d44 : k===4||k===7||k===10 ? 0x3e554f : 0x46635c)+0x010101*light
      m.quad(p(a,y0,r0),p(a,y1,r1),p(b,y1,r1),p(b,y0,r0),tint)
    }
    m.planarTriangle([x,1.052,z],p(b,1.052,.368),p(a,1.052,.368),i%4 ? 0x526862 : 0x495d54,1)
    if(i%3!==1){
      const theta=a+.071+random()*.045
      const height=.571+random()*.196, width=.008+random()*.034
      m.planarTriangle(p(theta,.543,.365),p(theta+width,height,.365),p(theta-width,height+.025,.365),
        i%2 ? 0x65594b : 0x666859,1)
    }
    if(i%3===0)m.beam(p(a,1.069,.373),p(b,1.069,.373),.0035,rust)
  }
  for(const [ox,oz,r] of [[.176,-.104,.055],[-.154,.071,.028]]){
    drum(m,1,x+ox,1.062,z+oz,r+.018,.025,iron)
    drum(m,1,x+ox,1.082,z+oz,r,.021,zinc,0x9a8d70)
    m.box(x+ox,1.097,z+oz,r*1.1,.017,r*.41,dark)
  }
  // Старая линия подходит сверху; латунный кран утоплен в нижней вмятине.
  wire(m,[[x,2.573,z-.537],[x,1.24,z-.537],[x,1.197,z-.43],[x-.025,1.16,z-.232],[x-.1,1.108,z-.188]],.029,0x647067)
  drum(m,1,x-.1,1.069,z-.188,.063,.068,0x454c42)
  drum(m,2,x+.09,.227,z+.328,.055,.103,iron)
  drum(m,2,x+.09,.227,z+.367,.032,.039,0x998356)
  m.box(x+.09,.269,z+.361,.077,.014,.046,0x9e6346)
  m.box(x+.09,.204,z+.365,.047,.039,.037,0x9f936e)
}
