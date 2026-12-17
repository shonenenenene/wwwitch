import type { CabinMesh } from './model.ts'
import { computerX, keys, tvPoint, tvYaw } from '../../src/shaft/cabin/electronics.ts'
import type { XYZ } from '../../src/shaft/batch.ts'

const black=0x18181a, bezel=0x292a2e, silver=0x939994, vent=0x0b0d0f

export function workstation(m:CabinMesh){
  const b=m.box.bind(m),r=m.rod.bind(m),x=computerX
  // Слева от монитора прежняя тёмная башня. У фасада своя рамка, приводы
  // утоплены, ниже кнопки питания — пара USB и разъёмы под наушники.
  const tower=-3.234
  m.cast(tower,1.046,-1.827,.252,.464,.432,black,.012)
  m.cast(tower,1.049,-1.615,.244,.446,.024,bezel,.008)
  b(tower,1.151,-1.602,.213,.183,.005,vent)
  for(let i=0;i<4;i++){
    const y=1.218-.044*i
    b(tower,y,-1.599,.206,.039,.009,i<2?0x36383b:0x242527)
    if(i>1)continue
    b(tower-.011,y+.005,-1.593,.171,.014,.004,black)
    b(tower+.078,y-.012,-1.592,.021,.005,.006,silver)
    b(tower-.084,y-.012,-1.593,.012,.003,.004,0x849b77)
  }
  for(const s of [-1,1]){
    b(tower+.025*s,1.018,-1.602,.036,.014,.006,silver)
    b(tower+.025*s,1.018,-1.598,.03,.01,.004,vent)
    r([tower+s*.071,1.018,-1.604],[tower+s*.071,1.018,-1.598],.007,s===1?0x8caa91:0xa57570,8)
    r([tower+s*.071,1.018,-1.6],[tower+s*.071,1.018,-1.597],.004,vent,8)
  }
  const button=(radius:number,z:number,col:number)=>r([tower-.068,.948,-1.605],[tower-.068,.948,z],radius,col,12)
  button(.021,-1.597,silver)
  button(.018,-1.595,0x95c6c7)
  button(.015,-1.593,0x33363b)
  b(tower+.068,.947,-1.601,.018,.005,.004,0x97ffbd)
  for(let i=0;i<7;i++)b(tower,.85+i*.009,-1.602,.2,.004,.004,vent)
  for(let i=0;i<10;i++)b(tower+.126,.938+i*.012,-1.93,.003,.005,.122,0x44464b)
  m.cable([[tower,.936,-2.039],[-3.112,.859,-2.061],[-2.831,.843,-1.959],[-2.683,1.176,-1.84]],.009,black)

  // Широкая ЖК-панель на поворотной стойке. Активная область в desktopGlass.
  m.cast(x,.832,-1.79,.379,.032,.216,black,.008)
  b(x,.99,-1.8,.084,.307,.055,bezel)
  r([x-.087,1.092,-1.808],[x+.087,1.092,-1.808],.028,black,10)
  m.cast(x,1.28,-1.797,.836,.513,.067,black,.012)
  m.cast(x,1.282,-1.845,.613,.322,.069,bezel,.032)
  for(let i=0;i<15;i++)b(x-.224+.032*i,1.537,-1.797,.023,.002,.013,vent)
  b(x,1.284,-1.761,.796,.46,.014,0x294459)
  b(x,1.04,-1.762,.069,.006,.005,silver)
  for(let i=0;i<5;i++)b(x+.188+i*.022,1.04,-1.762,.013,.004,.006,0x55585a)
  b(x+.315,1.04,-1.762,.015,.005,.005,0x9de289)

  // Отдельная клавиатура: группы в тёмных нишах и ступенчатые ряды колпачков.
  m.cast(-2.688,.83,-1.47,.582,.033,.212,bezel,.007)
  b(-2.688,.847,-1.46,.546,.003,.158,vent)
  for(const {x,y,z,w,face} of keys){
    const h=y-.847-.001
    m.solid([x,.847+h/2,z],'box('+[w,.02,h]+') | bevel(top_rim,.0018)',[0x42434a,0x565762,0x8c503c][face])
  }
  b(-2.868,.851,-1.559,.175,.012,.019,black)
  for(let i=0;i<4;i++)b(-2.934+i*.044,.858,-1.559,.012,.003,.006,i===0?0xb7e18f:0x7d8467)
  const coil:XYZ[]=[[-2.967,.836,-1.566],[-3.007,.83,-1.607]]
  for(let i=0;i<=52;i++){
    const a=i/52*Math.PI*16
    coil.push([-3.013+.011*Math.cos(a),.83+.01*Math.sin(a),-1.621-i*.0029])
  }
  m.cable([...coil,[-3.013,.83,-2.039],[-2.984,.856,-2.085],[-3.146,.886,-2.04]],.0036,black)
}

// Плоский телевизор на тумбе, экран и стойка повернуты под одним углом к дивану.
// d=0 — лицевая сторона рамки. Стекло расположено на 2 мм перед подложкой.
export function receiver(m:CabinMesh){
  const p=tvPoint
  const block=(x:number,y:number,d:number,w:number,h:number,t:number,c:number,r=.002)=>
    m.cast(...p(x,y,d),w,h,t,c,r,1,tvYaw)
  block(0,.79,-.025,.392,.031,.23,black,.009)
  block(0,.856,-.046,.078,.115,.043,bezel)
  block(0,1.098,-.0355,.788,.462,.071,black,.01)
  block(0,1.09,-.071,.526,.29,.034,bezel,.012)
  block(0,1.098,0,.751,.427,.008,0x373a3d)
  block(0,1.098,.004,.743,.419,.004,vent,.001)
  block(0,.878,.001,.052,.005,.005,silver,.001)
  block(.343,.878,.002,.012,.006,.006,0xb53523,.001)
  for(let i=0;i<5;i++)block(.394,1.024+i*.025,-.03,.005,.016,.009,0x505054,.001)
  for(let i=0;i<14;i++){
    const a=-.208+.032*i
    const cap=(u:number,d:number)=>p(a+u,1.330,d)
    m.face(cap(0,-.024),cap(.022,-.024),cap(.022,-.046),cap(0,-.046),0x404143)
  }
}
