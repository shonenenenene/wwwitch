import type { Kit } from '../architecture'
import type { XYZ } from '../batch'
import { regions } from '../cabin/regions.ts'
import { yardProps } from '../repairYard.ts'

const iron=0x293734, brass=0xb48c59, enamel=0x4a615b, wood=0x8c5836
const [x,z,width]=yardProps.seat

export function salvageBench({metal:m,photos}: Kit) {
  const b=m.box.bind(m)
  const length=width-.048
  // Сварная рама из гнутой полосы. Башмаки притянуты к плите анкерами.
  for(const s of [-1,1]){
    const u=x+s*1.12
    function bentBar(profile:number[][],r:number,tint:number){
      for(let i=1;i<profile.length;i++){
        const [h,t]=profile[i-1],[H,T]=profile[i]
        m.beam([u,h,z+t],[u,H,z+T],r,tint)
      }
    }
    for(const dir of [-1,1]){
      const foot=z+.038+dir*.28
      b(u,.017,foot,.156,.034,.149,iron)
      for(const side of [-1,1]) b(u+side*.051,.04,foot,.024,.016,.027,brass)
      bentBar([[.031,.038+dir*.28],[.224,.038+dir*.17],[.348,.038+dir*.185],
        [.418,.038+dir*.263]],.047,enamel)
    }
    b(u,.407,z+.04,.099,.063,.713,iron)
    bentBar([[.39,-.204],[.56,-.256],[1.038,-.385]],.043,iron)
    bentBar([[.414,.276],[.58,.294],[.656,.239],[.675,.169],[.675,-.282]],.035,enamel)
    const scroll=Array.from({length:16},(_,i)=>{
      const r=.084-i*.004
      return [.579+r*Math.cos(i*.38),.167-r*Math.sin(i*.38)]
    })
    bentBar(scroll,.014,brass)
    b(u,.702,z-.003,.146,.052,.579,wood)
    photos.patch([u,.729,z-.003],[.146,0,0],[0,0,-.579],regions.oak,0xefbc83)
    for(const t of [-.225,.24]) b(u,.73,z+t,.02,.005,.02,brass)
    for(const h of [.204,.404,.664]) {
      const t=h>.5 ? -.281 : .038
      b(u+s*.044,h,z+t,.025,.048,.048,brass)
    }
  }
  b(x,.206,z+.038,2.25,.04,.05,iron)
  for(const side of [-1,1]){
    m.beam([x+.77*side,.415,z+.04],[x+1.12*side,.195,z+.04],.026,enamel)
  }

  // Доски сиденья и спинки с волокнами вдоль длинной стороны.
  for(let i=0;i<6;i++) {
    const t=z-.207+i*.109
    b(x,.466,t,length,.056,.099,i%2 ? wood : 0x915834)
    photos.patch([x,.495,t],[0,0,.099],[length,0,0],regions.wood,i===3 ? 0xf8d899 : 0xe7ae78)
    for(const side of [-1,1])b(x+side*1.12,.496,t,.019,.005,.019,brass)
  }
  for(let i=0;i<4;i++){
    const y=.581+i*.133,t=z-.197-i*.035
    const p=(s:number,v:number,d:number):XYZ=>[x+s*length/2,y+v,t-v*.26+d]
    const corners=[[-.06,.027],[.06,.027],[.06,-.027],[-.06,-.027]]
    for(let j=0;j<4;j++){
      const [a,c]=corners[j],[A,C]=corners[(j+1)%4]
      m.quad(p(-1,a,c),p(1,a,c),p(1,A,C),p(-1,A,C),[wood,0xb88552,0x71492f,0x462e23][j])
    }
    photos.patch([x,y,t+.029],[0,-.12,.0312],[length,0,0],regions.oak,i%2 ? 0xeab579 : 0xd7a26d)
    for(const side of [-1,1]){
      const cap=corners.map(([v,d])=>p(side,v,d))
      if(side>0)cap.reverse()
      m.quad(cap[0],cap[1],cap[2],cap[3],wood)
      b(x+side*1.12,y,t+.032,.022,.021,.014,brass)
    }
  }
  blanket(m)
  lantern(m)
}

// Плед перекинут через спинку и свисает с сиденья. Рисунок повторяет складки ткани.
function blanket(m:Kit['metal']){
  const path=[
    [-.415,.751],[-.411,1.022],[-.383,1.069],[-.284,1.068],
    [-.249,1.031],[-.117,.556],[-.072,.517],[.309,.516],
    [.378,.49],[.397,.448],[.405,.207],
  ]
  const color=[
    [0x9c4028,0x682f26,0xcc7340,0xcbae7a],
    [0x682f26,0x44332f,0x863d2d,0x956745],
    [0xcc7340,0x863d2d,0xe29b5d,0xe4c191],
    [0xcbae7a,0x956745,0xe4c191,0xffe6ad],
  ]
  const bands=[1,0,0,2,3,2,0,0,1,1,3,1]
  function point(index:number,t:number,y:number,distance:number):XYZ {
    const wave=Math.sin(index*1.29+distance*2)*.008+.004*Math.cos(index*.65)
    const flat=y>1.034 || (y>=.49 && y<=.54)
    return [x-.966+index*.019+.056*distance,y+(flat ? wave : 0),z+t+(flat ? 0 : wave)]
  }
  let distance=0
  for(let i=1;i<path.length;i++){
    const [t,y]=path[i-1],[T,Y]=path[i]
    const length=Math.hypot(T-t,Y-y), steps=Math.ceil(length/.03)
    for(let j=0;j<steps;j++){
      const row=(k:number,col:number)=>point(col,t+(T-t)*k/steps,y+(Y-y)*k/steps,distance+length*k/steps)
      for(let u=0;u<24;u++){
        const v=Math.floor((distance+length*j/steps)/.023)
        const tint=color[bands[u%12]][bands[v%12]]
        m.quad(row(j,u),row(j+1,u),row(j+1,u+1),row(j,u+1),tint)
      }
    }
    distance+=length
  }
  for(let i=0;i<=24;i++){
    const [u,y,t]=point(i,.405,.207,distance)
    m.beam([u,y,t],[u+.008*Math.cos(i),y-.051-.011*Math.sin(i),t-.008],.007,i%3 ? 0xc99565 : 0x8d3e2e)
  }
}

function lantern(m:Kit['metal']){
  const u=x-1.12, v=z+.168
  const p=(i:number,h:number,r:number):XYZ=>[u+Math.sin(i*Math.PI/6)*r,h,v+Math.cos(i*Math.PI/6)*r]
  for(let i=0;i<12;i++){
    for(const [a,r,b,R,col] of [
      [.73,.067,.78,.073,iron],[.78,.07,.798,.061,brass],[.798,.055,.92,.055,0xffdd85],
      [.92,.084,.945,.056,enamel],[.945,.056,.97,.033,iron],[.97,.033,.97,0,brass],
    ])m.quad(p(i,a,r),p(i+1,a,r),p(i+1,b,R),p(i,b,R),col)
    if(i%3===0)m.beam(p(i,.784,.06),p(i,.932,.06),.007,iron)
    const arc=(j:number):XYZ=>[u+.056*Math.cos(j*Math.PI/12),.953+.093*Math.sin(j*Math.PI/12),v]
    m.beam(arc(i),arc(i+1),.006,brass)
  }
}
